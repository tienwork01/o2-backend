import { Inject, Injectable, OnModuleInit } from '@nestjs/common';

import {
  API_ENDPOINT,
  COMMON_CONSTANT, ELECTRONIC_INVOICE, Errors, PAYMENT_METHODS, ProductTypeNames,
} from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import {
  CategoryType, ElectronicInvoiceVerifiedStatus, OrderStatus,
  OrderType,
  Prisma,
  ProductGroup,
  PromotionType,
} from '@prisma/client';

import { EXPORT_SELLING_ORDER_MAPPING, EXPORT_SELLING_ORDER_RETURN_MAPPING, ORDER_STATUSES } from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { CategoryRepository } from '@n-modules/order-service/categories/categories.repository';
import { FindStaffByIdRequest, FindStaffByIdResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import {
  CreateServiceWalletsRequest,
  CreateServiceWalletsResponse,
  GetListComboServiceWalletsGrpcRequest,
  GetListComboServiceWalletsGrpcResponse,
  GetListSingleServiceWalletsGrpcRequest,
  GetListSingleServiceWalletsGrpcResponse,
  GetPrescriptionsByCodesRequest,
  GetPrescriptionsByCodesResponse,
} from '@n-protos/gen/src/protos/clinic-services_pb';
import { CreateElectronicInvoiceRequest, GetElectronicInvoiceByOrderCodeRequest, GetElectronicInvoiceByOrderCodeResponse } from '@n-protos/gen/src/protos/integration-services_pb';
import {
  GetListProductByIdsRequest, GetListProductByIdsResponse, GetListProductPriceByIdsRequest, GetListProductPriceByIdsResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import { GetListPromotionsByIdsRequest, GetListPromotionsByIdsResponse } from '@n-protos/gen/src/protos/promotion-services_pb';
import { mapKeys } from '@n-utils/map-key.util';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { ClientGrpc } from '@nestjs/microservices';
import crypto from 'crypto';
import moment from 'moment-timezone';
import { firstValueFrom, lastValueFrom } from 'rxjs';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { logger } from '@n-utils';
import { LarkService } from '@n-modules/event-tracker-service/lark/lark.service';
import { FilterOrderDto } from '../dtos';
import { OrderRepository } from '../orders.repository';

type PaginationParams = {
  page?: number;
  pageSize?: number;
  promotionType?: PromotionType;
};

@Injectable()
export class OrderService implements OnModuleInit {
  private clinicGrpcClient;

  private productGrpcClient;

  private authGrpcClient;

  private integrationServiceGrpcClient;

  private promotionServiceGrpcClient;

  private customerGrpcClient;

  private readonly serviceWalletLogger = logger({
    infoFile: 'service-wallet-info.log',
    errorFile: 'service-wallet-error.log',
  });

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly httpService: HttpService,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject('INTEGRATION_GRPC_SERVICE') private readonly integrationServiceGrpc: ClientGrpc,
    @Inject('PROMOTION_GRPC_SERVICE') private readonly promotionServiceGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    private readonly configService: ConfigService,
    private readonly larkService: LarkService,
  ) { }

  private misaTaxCode = this.configService.get('misa.misaTaxCode');

  private misaUsername = this.configService.get('misa.misaUsername');

  private misaPassword = this.configService.get('misa.misaPassword');

  private misaUrl = this.configService.get('misa.misaUrl');

  /**
   * Generate InvSeries with current year based on invoice series structure:
   * - First 2 chars: Invoice type (e.g., 1C)
   * - Next 2 chars: Year (last 2 digits)
   * - Last 3 chars: Organization code (e.g., MOS, MBA, MTN)
   * @param baseInvSeries Base InvSeries template (e.g., '1C25MOS')
   * @returns Updated InvSeries with current year
   */
  private generateInvSeriesWithCurrentYear(baseInvSeries: string): string {
    const currentYear = moment().tz(TIMEZONE_VN).year();
    const yearSuffix = currentYear.toString().slice(-2);

    // Extract prefix (first 2 chars) and suffix (last 3 chars)
    const prefix = baseInvSeries.substring(0, 2);
    const suffix = baseInvSeries.substring(baseInvSeries.length - 3);

    return `${prefix}${yearSuffix}${suffix}`;
  }

  onModuleInit() {
    this.clinicGrpcClient = this.clinicGrpc.getService('ClinicServices');
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    this.integrationServiceGrpcClient = this.integrationServiceGrpc.getService('IntegrationServices');
    this.promotionServiceGrpcClient = this.promotionServiceGrpc.getService('PromotionServices');
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
  }

  async findAll(
    platformId: number,
    filter: FilterOrderDto,
  ) {
    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE } = filter;

    const hasFilter = this.hasSomeFilter(filter);

    if (!hasFilter) {
      return makePaginationResponse([], page, pageSize, 0);
    }

    if (filter.search && filter.search.length < COMMON_CONSTANT.MIN_SEARCH_LENGTH) {
      return makePaginationResponse([], page, pageSize, 0);
    }

    const data = await this.orderRepository.findAll(platformId, filter);
    const { count } = await this.orderRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  // check if filter get all has any field has value
  private hasSomeFilter(filter: FilterOrderDto) {
    const cloneFilter = { ...filter };
    delete cloneFilter.page;
    delete cloneFilter.pageSize;
    delete cloneFilter.orderType;

    return !!Object.keys(cloneFilter).length;
  }

  async getListOrdersByReferenceCode(platformId: number, referenceCode: string) {
    const data = await this.orderRepository.findListOrdersByReferenceCode(platformId, referenceCode);
    return data;
  }

  async export(platformId: number, filter: FilterOrderDto, limit: number, offset: number) {
    const { orderType } = filter;
    const queryResult = await this.orderRepository.export(platformId, filter, limit, offset);

    const data = queryResult.flatMap((order) =>
      order.items.map((item) => ({
        code: order.code,
        referenceCode: order.referenceCode,
        customerId: order.customerId,
        customerName: order.customerName,
        // customerPhone: order.customerPhone,
        branchName: order.branchName,
        warehouseName: order.warehouseName,
        totalAmount: order.totalAmount,
        status: ORDER_STATUSES[order.status],
        productName: item.name,
        sku: item.sku,
        unitMeasurement: item.uomName,
        quantity: item.quantity,
        sellingPrice: item.sellingPrice,
        totalDiscount: item.totalDiscount,
        finalSellingPrice: item.finalSellingPrice,
        itemTotalPrice: item.totalPrice,
        createdAt: moment.tz(order.createdAt, 'Asia/Bangkok').format('HH:mm DD/MM/yyyy'),
      })));

    const mapping = orderType === 'SOR' ? EXPORT_SELLING_ORDER_RETURN_MAPPING : EXPORT_SELLING_ORDER_MAPPING;
    const mappedData = data.map((one) => mapKeys(one, mapping));

    return mappedData;
  }

  async getOrderByReferenceCode(platformId: number, referenceCode: string) {
    const result = await this.orderRepository.findOrderByReferenceCode(platformId, referenceCode);

    if (typeof result === 'undefined') {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    return result;
  }

  async duplicateOrder(platformId: number, id: number, creatorUser: GetUserDto) {
    const existedOrder = await this.orderRepository.findById(platformId, id);

    if (!existedOrder) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    const duplicatedOrder = await this.orderRepository.duplicate(
      platformId,
      id,
      creatorUser,
    );

    return duplicatedOrder;
  }

  async updateOrderStatus(platformId: number, orderCode: string, status: OrderStatus) {
    const existedOrder = await this.orderRepository.findByCode(platformId, orderCode, true, true, true);

    if (!existedOrder) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    return this.orderRepository.updateOrderStatus(platformId, existedOrder.id, status);
  }

  async getListTotalAmountByListPrescriptionCode(platformId: number, listPrescriptionCode: string[]) {
    if (!listPrescriptionCode.length) {
      return [];
    }
    return this.orderRepository.getListTotalAmountByListPrescriptionCode(platformId, listPrescriptionCode);
  }

  async getListTotalAmountByListVisitId(platformId: number, listVisitId: number[]) {
    if (!listVisitId?.length) {
      return [];
    }
    return this.orderRepository.getListTotalAmountByListVisitId(platformId, listVisitId);
  }

  async createOrderBarcodes(platformId: number, isFirst: boolean, orderCode: string, barcodes: {
    itemLineId: number,
    barcodeId: number,
    quantity: number,
  }[]) {
    const existedOrder = await this.orderRepository.findByCode(platformId, orderCode, true, true, true);

    if (existedOrder) {
      const createBarcodesData = [];
      const updateBarcodesData = [];

      barcodes.forEach((barcode) => {
        const existedItem = existedOrder.orderServiceItems.find((item) => item.itemLineId === barcode.itemLineId);

        if (!existedItem) {
          throw new BaseException(Errors.ORDER.CREATE_ORDER_BARCODE_FAILED);
        }

        const existedBarcode = existedItem.barcode.find((one) => one.barcodeId === barcode.barcodeId);

        const data = {
          platformId,
          itemId: existedItem.id,
          itemLineId: barcode.itemLineId,
          barcodeId: barcode.barcodeId,
          quantity: barcode.quantity,
        };

        if (existedBarcode) {
          updateBarcodesData.push(data);
        } else {
          createBarcodesData.push(data);
        }
      });

      if (createBarcodesData.length) {
        await this.orderRepository.createOrderBarcodes(createBarcodesData);
      }

      if (updateBarcodesData.length && !isFirst) {
        await Promise.all(updateBarcodesData.map((barcode) => this.orderRepository.updateOrderBarcode(
          platformId,
          barcode.itemId,
          barcode.itemLineId,
          barcode.barcodeId,
          barcode.quantity,
        )));
      }

      return { count: createBarcodesData.length + updateBarcodesData.length };
    }

    return { count: 0 };
  }

  async findAllOrdersByCustomerId(platformId: number, customerId: number, filter: FilterOrderDto) {
    const data = await this.orderRepository.findAllOrdersByCustomerId(platformId, customerId, filter);
    const filtered = data.filter((one) => one.prescription?.length >= 1);

    return filtered;
  }

  async getOrdersByReferenceCode(platformId: number, referenceCode: string) {
    return this.orderRepository.findOrdersByReferenceCode(platformId, referenceCode);
  }

  async getListOrderPaymentsByOrderId(platformId: number, orderId: number) {
    return this.orderRepository.findOrderPaymentsByOrderId(platformId, orderId, { paymentMethod: true });
  }

  async findReferenceOrder(platformId: number, referenceCode: string) {
    const orderByCode = await this.orderRepository.findByCode(platformId, referenceCode);
    if (!orderByCode) {
      return null;
    }
    const orderById = await this.orderRepository.findById(platformId, orderByCode.id, false, false, false, false, false, false, true);
    return orderById;
  }

  async checkOrderHasServiceProduct(platformId: number, orderId: number) {
    const orderItems = await this.orderRepository.findOrderItemsByOrderId(platformId, orderId);
    return orderItems.some((item) =>
      (item.productTypeName === ProductTypeNames.SERVICE ||
        item.productTypeName === ProductTypeNames.COMBO_SERVICE) &&
      item.quantity > 0);
  }

  async getOrderForOutpatient(platformId: number, customerId: number) {
    const orders = await this.orderRepository.findOrdersForOutpatient(platformId, customerId);

    const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);

    const onlineBranch = branches.find((one) => one.name === 'Online');

    const getPrescriptionsByCodesBody = new GetPrescriptionsByCodesRequest({
      platformId,
      codes: orders.map((order) => order.referenceCode),
    });

    const getPrescriptionsByCodes = this.clinicGrpcClient.getPrescriptionsByCodes(getPrescriptionsByCodesBody);

    const getPrescriptionsByCodesResponse = new GetPrescriptionsByCodesResponse(await firstValueFrom(getPrescriptionsByCodes));

    const firstOrder = orders.map((order) => {
      const prescription = getPrescriptionsByCodesResponse?.prescriptions?.find((one) => one.code === order.referenceCode);

      return { ...order, prescription };
    })
      .find((order) => {
        const isFromOnlineBranch = order.branchId === onlineBranch?.id || order.prescription.branchId === onlineBranch?.id;

        return !isFromOnlineBranch && order.prescription.createdById;
      });

    const getListProductByIdsRequest = new GetListProductByIdsRequest({
      platformId,
      ids: firstOrder?.orderServiceItems.map((item) => item.productId),
    });

    const getListProductByIds = this.productGrpcClient.getListProductByIds(getListProductByIdsRequest);

    const getListProductByIdsResponse = new GetListProductByIdsResponse(await firstValueFrom(getListProductByIds));

    const findStaffByIdRequest = new FindStaffByIdRequest({
      platformId,
      staffIds: [firstOrder?.prescription?.createdById],
    });
    const findStaffById = this.authGrpcClient.findStaffById(findStaffByIdRequest);
    const result = new FindStaffByIdResponse(await firstValueFrom(findStaffById));
    const staff = result.staffs[0];
    if (!firstOrder) return undefined;

    const data = {
      ...firstOrder,
      orderServiceItems: firstOrder.orderServiceItems.map((item) => ({
        ...item,
        productGroup: getListProductByIdsResponse.products.find((one) => one.id === item.productId)?.group,
      })),
      prescription: { ...firstOrder.prescription, createdByName: staff?.staffLegalName || staff?.staffName },
    };

    return data;
  }

  async getListOrdersByPromotionId(platformId: number, promotionId: number, filter: PaginationParams) {
    return this.orderRepository.findOrdersByPromotionIdV2(platformId, promotionId, filter);
  }

  async getPurchaseQuantityInProductIdsByCustomerId(platformId: number, customerId: number, productIds: number[]) {
    const listProductsWithPurchaseQuantity = await this.orderRepository.getPurchaseQuantityInProductIdsByCustomerId(platformId, customerId, productIds);
    const result = productIds.map((item) => {
      const purchaseQuantity = listProductsWithPurchaseQuantity.find((p) => p.productId === item);
      return {
        productId: item,
        purchaseQuantity: purchaseQuantity?.purchaseQuantity ? Number(purchaseQuantity?.purchaseQuantity) : 0,
      };
    });

    return result;
  }

  async getAmountOfProductSold(platformId: number, from: string, to: string) {
    const result = await this.orderRepository.getAmountOfProductSold(platformId, from, to);

    const formatResult = result.map((one) => ({
      ...one,
      soldQuantity: Number(one.soldQuantity),
    }));

    return formatResult;
  }

  async getListOrdersByVisitId(platformId: number, visitId: number) {
    return this.orderRepository.findOrdersByVisitId(platformId, visitId);
  }

  async getListOrderItemsByVisitIds(platformId: number, visitIds: number[], page: number, pageSize: number, search?: string, group?: ProductGroup, status?: 'USING' | 'FINISHED') {
    const result = await this.orderRepository.findOrderItemsByVisitIds(platformId, visitIds, search);

    const productIds = result.flatMap((one) => one.items.map((item) => item.productId));

    if (productIds.length === 0) {
      return {
        total: 0,
        data: [],
      };
    }

    const getListProductByIdsRequest = new GetListProductByIdsRequest({
      platformId,
      ids: productIds,
    });

    const getListProductByIds = this.productGrpcClient.getListProductByIds(getListProductByIdsRequest);

    const getListProductByIdsResponse = new GetListProductByIdsResponse(await firstValueFrom(getListProductByIds));

    const data = result.map((one) => ({
      ...one,
      items: one.items.map((item) => {
        const foundProduct = getListProductByIdsResponse.products.find((product) => product.id === item.productId);
        return {
          ...item,
          estimatedUsageTime: foundProduct?.estimatedUsageTime,
          usedDay: moment().tz(TIMEZONE_VN).startOf('day').diff(moment(item.createdAt).tz(TIMEZONE_VN).startOf('day'), 'days'),
          group: foundProduct?.group,
          productTypeName: foundProduct?.productType?.name,
        };
      })
        .filter((item) => item.productTypeName !== ProductTypeNames.NON_PHYSICAL),
    }));

    const filteredDataByStatus = (() => {
      switch (status) {
        case 'USING':
          return data.filter((one) => one.items.some((item) => item.usedDay < item.estimatedUsageTime && item.estimatedUsageTime > 0)).map((one) => ({
            ...one,
            items: one.items.filter((item) => item.usedDay < item.estimatedUsageTime && item.estimatedUsageTime > 0),
          }));
        case 'FINISHED':
          return data.filter((one) => one.items.some((item) => item.usedDay >= item.estimatedUsageTime && item.estimatedUsageTime > 0)).map((one) => ({
            ...one,
            items: one.items.filter((item) => item.usedDay >= item.estimatedUsageTime && item.estimatedUsageTime > 0),
          }));
        default:
          return data;
      }
    })();

    const filteredDataByGroup = group ? filteredDataByStatus.filter((one) => one.items.some((item) => item.group === group)).map((one) => ({
      ...one,
      items: one.items.filter((item) => item.group === group),
    })) : filteredDataByStatus;

    const paginatedResult = (group || search || status) ? filteredDataByGroup.filter((one) => one.items?.length).slice((page - 1) * pageSize, page * pageSize) : filteredDataByGroup;

    return {
      total: filteredDataByGroup.length,
      data: paginatedResult,
    };
  }

  async calculateAccumulatedDoseByVisits(visitIds: number[], productAccumulatedDoses: { productId: number, accumulatedDose: number }[]) {
    return this.orderRepository.calculateAccumulatedDoseByVisits(visitIds, productAccumulatedDoses);
  }

  async getQuantityProductOfVisit(platformId: number, from: string, to: string, productIds: number[]) {
    return this.orderRepository.getQuantityProductOfVisit(platformId, from, to, productIds);
  }

  async findFirstVisitReachingAccumulatedDose(
    visitIds: number[],
    productAccumulatedDoses: { productId: number, accumulatedDose: number }[],
    targetTotalAccumulatedDose: number,
  ) {
    return this.orderRepository.findFirstVisitReachingAccumulatedDose(visitIds, productAccumulatedDoses, targetTotalAccumulatedDose);
  }

  async calculateAccumulatedDoseByTreatmentDoses(
    treatmentDoses: {
      treatmentDoseId: number;
      visitIds: number[];
      endDate?: string;
    }[],
    productAccumulatedDoses: { productId: number; accumulatedDose: number }[],
  ) {
    return this.orderRepository.calculateAccumulatedDoseByTreatmentDoses(treatmentDoses, productAccumulatedDoses);
  }

  async findVisitsByCustomerProduct(customerId: number, productIds: number[]) {
    return this.orderRepository.findVisitsByCustomerProduct(customerId, productIds);
  }

  async getUniqueCreatedDates(customerId: number, productIds: number[]) {
    return this.orderRepository.getUniqueCreatedDates(customerId, productIds);
  }

  async getNetQuantityByCustomerAndProducts(customerIds: number[], productIds: number[]) {
    if (customerIds.length === 0) return [];

    return this.orderRepository.getNetQuantityByCustomerAndProducts(customerIds, productIds);
  }

  async updateAdviceNurse(platformId: number, visitId: number, adviceNurse: string) {
    return this.orderRepository.updateAdviceNurse(platformId, visitId, adviceNurse);
  }

  private hashAndEncode(id: number) {
    const hash = crypto.createHash('sha256').update(String(id)).digest();
    const sliced = hash.subarray(0, 16);
    return sliced.toString('hex');
  }

  async prepareElectronicInvoice(platformId: number, orderId: number) {
    const order = await this.orderRepository.findById(platformId, orderId, true, true, true, true, true, false, true);

    if (!order) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    const {
      orderType, code, referenceCode, id, orderPayments = [], createdAt, creatorId, creatorName,
    } = order.order;

    // For return orders (SOR), retrieve original invoice and order data
    const orgInvoice = orderType === OrderType.SOR
      ? await this.getOrgInvoice(platformId, referenceCode)
      : null;

    const orgOrderId = orderType === OrderType.SOR
      ? (await this.orderRepository.findByCode(platformId, referenceCode)).id
      : null;

    const orgOrder = orgOrderId
      ? await this.orderRepository.findById(platformId, orgOrderId, true, true, true, true, true)
      : order;

    const {
      voucherAmount, orderPromotions, companyName, taxCode, companyAddress, companyEmail, customerId,
      customerName, customerPhone, customerEmail, branchId, branchName, warehouseName,
      orderPayments: orderPaymentsOrg = [],
    } = orgOrder.order;

    // Map order items with returning quantity for SOR orders
    const orderItems = orderType === OrderType.SOR
      ? orgOrder.order.orderItems.map((one) => ({
        ...one,
        returningQuantity: order.order.orderItems.find((item) => item.itemLineId === one.itemLineId)?.quantity ?? 0,
      }))
      : order.order.orderItems.map((one) => ({
        ...one,
        returningQuantity: 0,
      })).sort((a, b) => a.itemLineId - b.itemLineId);

    const orderRefId = this.hashAndEncode(id);
    const appEnv = this.configService.get('app.env');

    // Get invoice template based on environment and branch
    let invoiceTemplate;

    if (appEnv === 'development') {
      invoiceTemplate = {
        InvSeries: this.generateInvSeriesWithCurrentYear('1C25MOS'),
        IPTemplateID: '84eef844-edda-400c-9ee0-17bb8abff230',
      };
    } else {
      const invoiceTemplateMap = {
        1: { InvSeries: this.generateInvSeriesWithCurrentYear('1C25MBA'), IPTemplateID: 'b2012edb-12d2-44d2-a06a-c0f4e9d19950' },
        2: { InvSeries: this.generateInvSeriesWithCurrentYear('1C25MTN'), IPTemplateID: '050d62f3-afcc-4a6f-9fb9-8fa0c07f29e0' },
        3: { InvSeries: this.generateInvSeriesWithCurrentYear('1C25MCT'), IPTemplateID: 'ad854d58-4d4a-4642-8fa4-7a54e6f260ff' },
        4: { InvSeries: this.generateInvSeriesWithCurrentYear('1C25MBN'), IPTemplateID: '398f8f9c-6a91-4246-a111-6cfcf5a7bea2' },
        5: { InvSeries: this.generateInvSeriesWithCurrentYear('1C25MGN'), IPTemplateID: '7e4f9b64-c127-4beb-8dca-a58ddde39096' },
        6: { InvSeries: this.generateInvSeriesWithCurrentYear('1C25MSN'), IPTemplateID: 'd26b0ea8-5af2-4f37-9b77-bb342dabb86d' },
        229: { InvSeries: this.generateInvSeriesWithCurrentYear('1C25MBA'), IPTemplateID: 'b2012edb-12d2-44d2-a06a-c0f4e9d19950' },
      };

      invoiceTemplate = invoiceTemplateMap[branchId] ?? (await this.getMisaInvoiceTemplates())[0];
    }

    const paymentTime = orderPayments[0]?.createdAt ? new Date(`${orderPayments[0].createdAt}Z`) : null;
    const loyaltyAmount = Number(orderPaymentsOrg.find((one) => one.paymentMethodName === PAYMENT_METHODS.LOYALTY_POINT)?.amount ?? 0);

    // Calculate total amount after tax (this is the expected final invoice total)
    const totalAmountAfterTax = Number(order.order.totalAmount || 0) - loyaltyAmount;

    // Prepare invoice detail items
    let invoiceItems = await this.prepareInvoiceDetail(
      platformId,
      orderRefId,
      orderItems,
      Number(voucherAmount),
      orderPromotions,
      orderType,
      loyaltyAmount
    );

    const normalItems = invoiceItems.filter((one) => one.inventoryItemType === 0);
    const promotionItems = invoiceItems.filter((one) => one.inventoryItemType === 4);

    // Helper: Convert any value to finite number
    const getFiniteNumber = (value: unknown): number => {
      if (value === null || typeof value === 'undefined') return 0;
      if (typeof value === 'number') return Number.isFinite(value) ? value : 0;

      const maybeDecimal = value as { toNumber?: () => number };
      if (maybeDecimal && typeof maybeDecimal.toNumber === 'function') {
        const n = maybeDecimal.toNumber();
        return Number.isFinite(n) ? n : 0;
      }

      if (typeof value === 'string') {
        const cleaned = value.replace(/[\s,]/g, '');
        const n = Number(cleaned);
        return Number.isFinite(n) ? n : 0;
      }

      const n = Number(value);
      return Number.isFinite(n) ? n : 0;
    };

    // Helper: Sum array items by selector
    const sumBy = <T>(items: T[], selector: (item: T) => unknown): number =>
      items.reduce((acc, item) => acc + getFiniteNumber(selector(item)), 0);

    // Calculate subtotals and VAT amounts
    const saleAmountNormal = sumBy(normalItems, (i) => i.amountOc);
    const saleAmountPromotion = sumBy(promotionItems, (i) => i.amountOc);
    const vatAmountNormal = sumBy(normalItems, (i) => i.vatAmountOc);
    const vatAmountPromotion = sumBy(promotionItems, (i) => i.vatAmountOc);

    let totalSaleAmountOc = Number((saleAmountNormal - saleAmountPromotion).toFixed(2));
    let totalVatAmountOc = Number((vatAmountNormal - vatAmountPromotion).toFixed(2));
    let totalAmountOC = Number((
      (Number.isFinite(totalSaleAmountOc) ? totalSaleAmountOc : 0) +
      (Number.isFinite(totalVatAmountOc) ? totalVatAmountOc : 0)
    ).toFixed(2));

    // Reconcile invoice total with expected order total
    // If there's a discrepancy, adjust the last normal item to match
    const discrepancy = Math.round(totalAmountAfterTax) - totalAmountOC;

    if (Math.abs(discrepancy) > 0 && normalItems.length > 0) {
      // Find the last normal item (not a promotion)
      let lastNormalItemIndex = -1;
      for (let i = invoiceItems.length - 1; i >= 0; i--) {
        if (invoiceItems[i].inventoryItemType === 0) {
          lastNormalItemIndex = i;
          break;
        }
      }

      if (lastNormalItemIndex >= 0) {
        const lastItem = invoiceItems[lastNormalItemIndex];
        const newAmountAfterTax = lastItem.amountAfterTax + discrepancy;

        // Ensure adjusted amount is non-negative
        if (newAmountAfterTax >= 0) {
          // Recalculate VAT and amounts from the adjusted total
          const newVatAmountOc = Math.round((newAmountAfterTax * lastItem.vatRate) / (1 + lastItem.vatRate));
          const newAmountOc = newAmountAfterTax - newVatAmountOc;
          const newUnitPrice = lastItem.quantity !== 0 ? newAmountOc / lastItem.quantity : 0;
          const newUnitAfterTax = lastItem.quantity !== 0
            ? newAmountAfterTax / lastItem.quantity
            : lastItem.unitAfterTax;

          // Update the last item with adjusted values
          invoiceItems[lastNormalItemIndex] = {
            ...lastItem,
            amountOc: Math.round(newAmountOc),
            amount: Math.round(newAmountOc),
            vatAmountOc: newVatAmountOc,
            vatAmount: newVatAmountOc,
            unitPrice: Number(newUnitPrice.toFixed(2)),
            amountAfterTax: Math.round(newAmountAfterTax),
            unitAfterTax: newUnitAfterTax,
          };

          // Recalculate totals with the adjusted item
          const adjustedNormalItems = invoiceItems.filter((one) => one.inventoryItemType === 0);
          const adjustedSaleAmountNormal = sumBy(adjustedNormalItems, (i) => i.amountOc);
          const adjustedVatAmountNormal = sumBy(adjustedNormalItems, (i) => i.vatAmountOc);

          totalSaleAmountOc = Number((adjustedSaleAmountNormal - saleAmountPromotion).toFixed(2));
          totalVatAmountOc = Number((adjustedVatAmountNormal - vatAmountPromotion).toFixed(2));
          totalAmountOC = Number((
            (Number.isFinite(totalSaleAmountOc) ? totalSaleAmountOc : 0) +
            (Number.isFinite(totalVatAmountOc) ? totalVatAmountOc : 0)
          ).toFixed(2));
        }
      }
    }

    // Fetch customer data for invoice
    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(this.customerGrpcClient.findCustomerById(
        new FindCustomerByIdRequest({ platformId, customerId })
      ))
    );

    const customerAddress = [customer.address, customer.ward, customer.district, customer.province]
      .filter(Boolean)
      .join(', ');

    // Build electronic invoice data
    const electronicInvoiceCreateData: Prisma.IntegrationServiceElectronicInvoiceCreateInput = {
      platformId,
      refId: orderRefId,
      organizationUnitId: ELECTRONIC_INVOICE.ORGANIZATION_UNIT_ID,

      invTemplateNo: '1',
      invoiceType: 10,
      invSeries: invoiceTemplate?.InvSeries,
      invDate: paymentTime,

      accountObjectName: companyName ?? null,
      accountObjectTaxCode: taxCode ?? null,
      accountObjectAddress: companyAddress || customerAddress || null,
      accountObjectId: this.hashAndEncode(customerId),
      accountObjectCode: customerId.toString(),
      accountObjectBankAccount: null,
      accountObjectBankName: null,

      contactName: customerName,
      receiverName: companyName || customerName,
      receiverMobile: customerPhone,
      receiverEmail: companyEmail || customerEmail || null,

      sendInvoiceStatus: 0,
      isInvoiceReceipted: false,
      paymentMethod: 'TM/CK',
      currencyCode: 'VND',
      currencyId: 'VND',
      exchangeRate: 1,
      exchangeRateOperation: 0,
      isMoreVatRate: true,

      totalSaleAmountOc,
      totalVatAmountOc,
      totalDiscountAmountOc: 0,
      discountRate: 0,
      totalAmountOC,
      totalSaleAmount: totalSaleAmountOc,
      totalVatAmount: totalVatAmountOc,
      totalDiscountAmount: 0,
      totalAmount: totalAmountOC,

      eInvoiceStatus: orderType === OrderType.SO ? 1 : 4,
      orgInvDate: paymentTime,

      // Reference original invoice for return orders
      ...(orgInvoice && {
        orgRefId: orgInvoice.refId,
        orgInvTemplateNo: '1',
        orgInvSeries: orgInvoice.invSeries.slice(-6),
        orgInvDate: new Date(orgInvoice.invDate),
        orgInvNo: orgInvoice.invNo,
      }),

      paymentStatus: 0,
      paymentRule: 0,
      sortOrder: 0,
      orgInvoiceType: 1,
      isInvoiceDeleted: false,
      invoiceTemplateId: invoiceTemplate?.IPTemplateID,
      isTaxReduction: false,
      isInheritFromOldTemplate: true,

      companyName,
      companyTaxCode: taxCode,
      sentTimes: 0,
      convertTimes: 0,
      invDateComputer: paymentTime,
      isImport: false,
      isInvoiceDiscount: false,
      editVersion: 0,

      orderId,
      orderCode: code,
      customerId,
      customerName,
      branchId,
      branchName,

      verifiedStatus: ElectronicInvoiceVerifiedStatus.PENDING,
      publishStatus: 0,

      // Set uniform VAT rate if all items have the same rate
      vatRate: Array.isArray(invoiceItems) && invoiceItems.length > 0 &&
        invoiceItems.every((one) => one.vatRate === invoiceItems[0].vatRate)
        ? invoiceItems[0].vatRate
        : null,
      vatName: Array.isArray(invoiceItems) && invoiceItems.length > 0 &&
        invoiceItems.every((one) => one.vatName === invoiceItems[0].vatName)
        ? invoiceItems[0].vatName
        : null,

      listFromStockName: warehouseName,
      createdAt: new Date(createdAt),
      createdById: creatorId,
      createdByName: creatorName,

      details: {
        createMany: {
          data: invoiceItems,
        },
      },
    };

    const createElectronicInvoiceRequest = new CreateElectronicInvoiceRequest({
      payload: JSON.stringify(electronicInvoiceCreateData),
    });

    // Return or process the request as needed
    const createElectronicInvoiceResponse = await firstValueFrom(
      this.integrationServiceGrpcClient.createElectronicInvoice(createElectronicInvoiceRequest)
    );
    return createElectronicInvoiceResponse;
  }

  async prepareInvoiceDetail(
    platformId: number,
    orderRefId: string,
    orderItems: (Awaited<ReturnType<typeof this.orderRepository.findById>>['order']['orderItems'][number] & { returningQuantity: number })[],
    orderVoucherAmount: number,
    promotions: Awaited<ReturnType<typeof this.orderRepository.findById>>['order']['orderPromotions'],
    orderType: OrderType,
    loyaltyAmount: number,
  ) {
    const detailsData = [];

    // Fetch product and pricing data
    const getProductByIdsRequest = new GetListProductByIdsRequest({
      platformId,
      ids: orderItems.map((item) => item.productId),
    });
    const getProductByIdsResponse = new GetListProductByIdsResponse(
      await firstValueFrom(this.productGrpcClient.getListProductByIds(getProductByIdsRequest))
    );
    const productByIdsMap = new Map(
      getProductByIdsResponse.products.map((product) => [product.id, product])
    );

    const getListProductPriceByIdsRequest = new GetListProductPriceByIdsRequest({
      platformId,
      ids: orderItems.map((item) => item.priceId),
    });
    const getListProductPriceByIdsResponse = new GetListProductPriceByIdsResponse(
      await firstValueFrom(this.productGrpcClient.getListProductPriceByIds(getListProductPriceByIdsRequest))
    );
    const productPriceByIdsMap = new Map(
      getListProductPriceByIdsResponse.prices.map((price) => [price.id, price])
    );

    // Step 1: Apply loyalty points and calculate line totals (tax-inclusive)
    let loyaltyPointsToApply = loyaltyAmount;
    const itemsWithFinalPrice = orderItems.map((item) => {
      let unitPriceAfterTax = item.priceAfterDiscount;

      // Apply loyalty points to non-medicine items first
      const originalQuantity = orderType === OrderType.SO ? item.quantity : item.returningQuantity;
      if (item.productGroup !== ProductGroup.MEDICINE && loyaltyPointsToApply > 0 && originalQuantity > 0) {
        const amountToSubtract = Math.min(loyaltyPointsToApply, item.priceAfterDiscount * originalQuantity);
        loyaltyPointsToApply -= amountToSubtract;
        unitPriceAfterTax -= amountToSubtract / originalQuantity;
      }

      // Set quantity (negative for return orders)
      const quantity = orderType === OrderType.SO ? item.quantity : item.returningQuantity * -1;
      const lineTotalAfterTax = unitPriceAfterTax * quantity;

      return {
        ...item,
        unitPriceAfterTax,
        quantity,
        lineTotalAfterTax,
        vatName: productPriceByIdsMap.get(item.priceId)?.vat?.name,
      };
    });

    const orderTotalAfterTax = itemsWithFinalPrice.reduce((sum, item) => sum + item.lineTotalAfterTax, 0);

    // Step 2: Allocate order-wide discount proportionally
    const totalDiscountAfterTax = orderVoucherAmount || 0;
    const itemsWithDiscount = itemsWithFinalPrice.map((item, index, array) => {
      let lineDiscount = 0;

      if (totalDiscountAfterTax > 0 && orderTotalAfterTax > 0) {
        const ratio = item.lineTotalAfterTax / orderTotalAfterTax;

        // Round down for all items except the last to ensure total equals orderVoucherAmount
        if (index < array.length - 1) {
          lineDiscount = Math.floor(totalDiscountAfterTax * ratio);
        } else {
          const otherDiscounts = array.slice(0, -1).reduce((sum, otherItem) => {
            const otherRatio = otherItem.lineTotalAfterTax / orderTotalAfterTax;
            return sum + Math.floor(totalDiscountAfterTax * otherRatio);
          }, 0);
          lineDiscount = totalDiscountAfterTax - otherDiscounts;
        }
      }

      return { ...item, lineDiscount };
    });

    // Step 3: Calculate line amounts after discount
    const itemsAfterDiscount = itemsWithDiscount.map((item) => ({
      ...item,
      lineAfterDiscount: item.lineTotalAfterTax - item.lineDiscount,
    }));

    // Step 4: Calculate VAT from tax-inclusive amounts
    // Formula: VAT = (amountAfterTax * vatRate) / (1 + vatRate)
    const itemsWithTax = itemsAfterDiscount.map((item) => {
      const amountAfterTax = item.unitPriceAfterTax * item.quantity;
      const vatAmount = Math.round((amountAfterTax * item.vatRate) / (1 + item.vatRate));
      const amountBeforeTax = amountAfterTax - vatAmount;

      return {
        ...item,
        vatAmount,
        amountBeforeTax,
        amountAfterTax,
      };
    });

    // Step 5: Build invoice detail items
    const invoiceDetailItems = itemsWithTax.map((item) => {
      const amountAfterTax = item.unitPriceAfterTax * item.quantity;
      const vatAmountOc = Math.round((amountAfterTax * item.vatRate) / (1 + item.vatRate));
      const amountOc = amountAfterTax - vatAmountOc;
      const unitPrice = item.quantity !== 0 ? amountOc / item.quantity : 0;
      const unitAfterTax = item.unitPriceAfterTax;

      return {
        platformId,
        refId: orderRefId,
        inventoryItemCode: item.sku,
        inventoryItemType: item.unitPriceAfterTax === 0 ? 2 : 0,
        description: productByIdsMap.get(item.productId)?.accountingName || item.productName,
        unitName: item.uomName,
        quantity: item.quantity,
        inWards: item.quantity,
        unitPrice: Number(unitPrice.toFixed(2)),
        amountOc: Math.round(amountOc),
        amount: Math.round(amountOc),
        vatRate: item.vatRate,
        vatName: item.vatName,
        vatAmountOc: Math.round(vatAmountOc),
        vatAmount: Math.round(vatAmountOc),
        isPromotion: item.unitPriceAfterTax === 0,
        unitAfterTax,
        amountAfterTax: Math.round(amountAfterTax),
        isDescription: false,
        lotNo: item.itemBarcodes.map((one) => one.lotNumber).join(', '),
        expireDate: item.itemBarcodes[0]?.expDate ? new Date(item.itemBarcodes[0].expDate) : null,
        productGroup: item.productGroup,
        productId: item.productId,
        originalQuantity: item.quantity,
        needsPriceAttention: item.unitPriceAfterTax < item.sellingPrice * 0.7,
        itemLineId: item.itemLineId,
        shouldBeSentToMisa: productByIdsMap.get(item.productId)?.shouldBeSentToMisa,
      };
    });

    // Sort and prepare items for creation
    const orderItemsToCreate = this.sortedProductsByProductGroup(invoiceDetailItems, orderType)
      .map((one) => {
        const data = { ...one };
        delete data.productId;
        delete data.originalQuantity;
        delete data.itemLineId;
        return data;
      })
      .filter((one) => one.quantity !== 0)
      .map((one, index) => ({
        ...one,
        sortOrder: index + 1,
        sortOrderView: index + 1
      }));

    detailsData.push(...orderItemsToCreate);

    let index = orderItemsToCreate.length;

    // Add loyalty points line if any points remain unapplied
    if (loyaltyPointsToApply > 0) {
      index += 1;
      detailsData.push({
        platformId,
        refId: orderRefId,
        inventoryItemCode: 'KM',
        inventoryItemType: 4,
        description: 'KM',
        unitName: 'Lần',
        quantity: 1,
        inWards: 1,
        unitPrice: loyaltyPointsToApply,
        amountOc: loyaltyPointsToApply,
        amount: loyaltyPointsToApply,
        vatRate: 0,
        vatName: 'Thuế KCT',
        vatAmountOc: 0,
        vatAmount: 0,
        sortOrder: index,
        sortOrderView: null,
        isPromotion: false,
        unitAfterTax: loyaltyPointsToApply,
        amountAfterTax: loyaltyPointsToApply,
        isDescription: false,
      });
    }

    // Handle promotion lines
    const orderPromotions = promotions.filter((one) =>
      one.amount > 0 &&
      one.promotionType !== PromotionType.PRODUCT_QUANTITY &&
      one.promotionType !== PromotionType.PURCHASE_QUANTITY
    );

    if (orderPromotions.length === 0) {
      // Final sort: Service items first
      const sortedDetailsData = detailsData.sort((a, b) => {
        const aIsService = a.productGroup === ProductGroup.SERVICE;
        const bIsService = b.productGroup === ProductGroup.SERVICE;

        if (aIsService && !bIsService) return -1;
        if (!aIsService && bIsService) return 1;
        return 0;
      });

      return sortedDetailsData.map((item, index) => ({
        ...item,
        sortOrder: index + 1,
        sortOrderView: item.inventoryItemType === 4 ? null : index + 1,
      }));
    }

    // Consolidate promotions by promotion ID
    const formatPromotions: typeof orderPromotions = orderPromotions.reduce((acc, current) => {
      const promotion = acc.find((one) => one.promotionId === current.promotionId);
      if (promotion) {
        promotion.amount += current.amount;
      } else {
        acc.push(current);
      }
      return acc;
    }, []);

    // Fetch promotion details
    const getListPromotionsByIdsRequest2 = new GetListPromotionsByIdsRequest({
      platformId,
      ids: formatPromotions.map((one) => one.promotionId),
    });

    const promotionResult = new GetListPromotionsByIdsResponse(
      await firstValueFrom(this.promotionServiceGrpcClient.getListPromotionsByIds(getListPromotionsByIdsRequest2))
    ).promotions;

    // Generate promotion line items
    const promotionItems = formatPromotions.flatMap((one) => {
      const foundPromotion = promotionResult.find((promotion) => promotion.id === one.promotionId);
      if (!foundPromotion) return [];

      // Determine applicable items (all products for loyalty conversions, services only for others)
      const applicableItems = foundPromotion.promotionType === PromotionType.CONVERTED_FROM_LOYALTY_POINTS
        ? itemsWithFinalPrice
        : itemsWithFinalPrice.filter((item) => item.productGroup === ProductGroup.SERVICE);

      // Group applicable items by VAT name
      const itemAmountAfterTaxGroupedByVatName: Record<string, number> = applicableItems
        .filter((item) => item.quantity !== 0)
        .reduce((acc, item) => {
          const { vatName } = item;
          if (!acc[vatName]) acc[vatName] = 0;
          acc[vatName] += item.lineTotalAfterTax;
          return acc;
        }, {});

      const totalAmountAfterTaxFromApplicableItems = applicableItems.reduce(
        (acc, item) => acc + item.lineTotalAfterTax,
        0
      );

      const vatRateLength = Object.keys(itemAmountAfterTaxGroupedByVatName).length;

      // Calculate allocation ratio for each VAT group
      const itemAmountRatioGroupedByVatName: Record<string, number> = Object.entries(itemAmountAfterTaxGroupedByVatName)
        .reduce((acc, [vatName, amount]) => {
          acc[vatName] = totalAmountAfterTaxFromApplicableItems > 0
            ? amount / totalAmountAfterTaxFromApplicableItems
            : 1 / vatRateLength;
          return acc;
        }, {});

      // Allocate promotion amount by VAT rate
      const promotionItemsByVat = Object.entries(itemAmountRatioGroupedByVatName).map(([vatName, ratio]) => {
        const vatRate = this.formatVatRate(vatName);
        const promotionAmountAfterTaxTemp = one.amount * ratio;

        return {
          vatName,
          vatRate: Number(vatRate),
          promotionAmountAfterTaxTemp,
        };
      });

      // Round all items except the last, then adjust the last to match total
      let totalCalculatedAmount = 0;
      const promotionItemsCalculated = promotionItemsByVat.map((item, index) => {
        if (index < promotionItemsByVat.length - 1) {
          const promotionAmountAfterTax = Math.round(item.promotionAmountAfterTaxTemp);
          totalCalculatedAmount += promotionAmountAfterTax;
          return { ...item, promotionAmountAfterTax };
        } else {
          return { ...item, promotionAmountAfterTax: 0 };
        }
      });

      // Adjust last item to ensure total equals promotion amount
      const lastItemIndex = promotionItemsCalculated.length - 1;
      promotionItemsCalculated[lastItemIndex] = {
        ...promotionItemsCalculated[lastItemIndex],
        promotionAmountAfterTax: one.amount - totalCalculatedAmount,
      };

      // Generate final promotion detail items
      return promotionItemsCalculated.map((item) => {
        index += 1;
        const promotionAmountAfterTax = item.promotionAmountAfterTax;
        const vatAmount = Math.round((promotionAmountAfterTax * item.vatRate) / (1 + item.vatRate));
        const unitPriceUnrounded = promotionAmountAfterTax - vatAmount;

        return {
          platformId,
          refId: orderRefId,
          inventoryItemCode: foundPromotion.code,
          inventoryItemType: 4,
          description: foundPromotion.name,
          unitName: 'Lần',
          quantity: 1,
          inWards: 1,
          unitPrice: unitPriceUnrounded,
          amountOc: unitPriceUnrounded,
          amount: unitPriceUnrounded,
          vatRate: item.vatRate,
          vatName: item.vatName,
          vatAmountOc: vatAmount,
          vatAmount: vatAmount,
          sortOrder: index,
          sortOrderView: null,
          isPromotion: false,
          unitAfterTax: promotionAmountAfterTax,
          amountAfterTax: promotionAmountAfterTax,
          isDescription: false,
        };
      });
    });

    detailsData.push(...promotionItems);

    // Final sort: Service items first, Promotion items last
    const sortedDetailsData = detailsData.sort((a, b) => {
      // Promotion items go to the end
      if (a.inventoryItemType === 4 && b.inventoryItemType !== 4) return 1;
      if (a.inventoryItemType !== 4 && b.inventoryItemType === 4) return -1;
      if (a.inventoryItemType === 4 && b.inventoryItemType === 4) return 0;

      // Service items go first
      const aIsService = a.productGroup === ProductGroup.SERVICE;
      const bIsService = b.productGroup === ProductGroup.SERVICE;

      if (aIsService && !bIsService) return -1;
      if (!aIsService && bIsService) return 1;
      return 0;
    });

    // Update sortOrder and sortOrderView after final sort
    return sortedDetailsData.map((item, index) => ({
      ...item,
      sortOrder: index + 1,
      sortOrderView: item.inventoryItemType === 4 ? null : index + 1,
    }));
  }

  async getMisaInvoiceTemplates() {
    const body = {
      taxcode: this.misaTaxCode,
      username: this.misaUsername,
      password: this.misaPassword,
    };

    const response = await firstValueFrom(this.httpService.post(`${this.misaUrl}/${API_ENDPOINT.GET_LIST_TEMPLATE}`, body, {
      headers: {
        'Content-Type': 'application/json',
      },
    }));

    const { data } = response.data;

    const invoiceTemplates = JSON.parse(data);

    return invoiceTemplates;
  }

  async getOrderByCode(platformId: number, code: string) {
    return this.orderRepository.findByCode(platformId, code);
  }

  async getOrgInvoice(platformId: number, orderCode: string) {
    const getOrgInvoiceRequest = new GetElectronicInvoiceByOrderCodeRequest({
      platformId,
      code: orderCode,
    });

    const getOrgInvoiceResponse = new GetElectronicInvoiceByOrderCodeResponse(
      await firstValueFrom(this.integrationServiceGrpcClient.getElectronicInvoiceByOrderCode(getOrgInvoiceRequest)),
    );

    return getOrgInvoiceResponse;
  }

  private formatVatRate(vatName: string) {
    if (vatName?.toLowerCase().includes('kct') || vatName?.toLowerCase().includes('kkk')) {
      return 0;
    }

    if (vatName?.toLowerCase().includes('thuế')) {
      const match = vatName.match(/\d+/);
      if (match) {
        const rate = parseInt(match[0], 10);
        return rate / 100;
      }
    }

    return Number.isNaN(Number(vatName)) ? 0 : Number(vatName);
  }

  private sortedProductsByProductGroup(orderItems: { productGroup: ProductGroup, productId: number, quantity: number, originalQuantity: number, itemLineId: number }[], orderType: OrderType) {
    if (!orderItems) return [];

    if (orderType === OrderType.SOR) {
      return orderItems.sort((a, b) => a.itemLineId - b.itemLineId);
    }

    const groupOrder = [
      ProductGroup.SERVICE,
      ProductGroup.MEDICINE,
      ProductGroup.OTHER,
      ProductGroup.MEDICAL_SUPPLIES,
    ];

    const productsWithIndex = orderItems.map((product) => ({
      ...product,
      productGroup: product.productGroup,
    }));

    const sortedProducts = productsWithIndex.sort((a, b) => {
      const indexA = groupOrder.indexOf(a.productGroup);
      const indexB = groupOrder.indexOf(b.productGroup);

      // First sort by productGroup
      if (indexA !== indexB) {
        return indexA - indexB;
      }

      // If productGroup is the same, sort by product id
      return a.productId - b.productId;
    });

    return sortedProducts;
  }

  async updateOrderItemsComponents(data: {
    platformId: number,
    id: number,
    components: {
      selectedIndex: number,
      options: {
        productId: number,
        productName: string,
        sku: string,
        quantity: number,
      }[],
    }[],
  }[]) {
    return Promise.all(data.map((item) =>
      this.orderRepository.updateOrderItemComponents(item.platformId, item.id, item.components as unknown as Prisma.InputJsonObject)));
  }

  async checkCustomerHasOrdersByStatus(customerId: number, statuses: string[]) {
    return this.orderRepository.checkCustomerHasOrdersByStatus(customerId, statuses);
  }

  async findFirstOrderWithAtLeastOneService(platformId: number, customerId: number) {
    return this.orderRepository.findFirstOrderWithAtLeastOneService(platformId, customerId);
  }

  async checkIfCustomerHasOrderWithVoucherId(platformId: number, customerId: number, voucherId: number) {
    return this.orderRepository.checkIfCustomerHasOrderWithVoucherId(platformId, customerId, voucherId);
  }

  async checkAndCreateServiceWallets(platformId: number, orderId: number, payload?: any) {
    try {
      this.serviceWalletLogger.info('Checking service wallets for order', {
        orderId,
        platformId,
        payload,
      });

      // Lấy order với order items
      const order = await this.orderRepository.findById(platformId, orderId, false, true, false, false);

      if (!order || !order.order) {
        this.serviceWalletLogger.error('Order not found', { orderId, platformId });
        return;
      }

      const { order: existedOrder } = order;

      // Check xem order có service products không
      const {
        orderItemsWithServiceProducts,
        orderItemsWithServiceProductCombos,
      } = await this.groupOrderItemsByProductType(existedOrder);

      if (orderItemsWithServiceProducts.length === 0 && orderItemsWithServiceProductCombos.length === 0) {
        this.serviceWalletLogger.info('Order has no service products, skipping', { orderId, platformId });
        return;
      }

      // Check service wallets đã được tạo chưa - check riêng biệt cho single và combo
      const productIds = orderItemsWithServiceProducts.map((item) => item.productId);
      const comboIds = orderItemsWithServiceProductCombos.map((item) => item.productId);

      const existingSingleServiceWallets = [];
      const existingComboServiceWallets = [];

      if (productIds.length > 0) {
        const getSingleServiceWalletsRequest = new GetListSingleServiceWalletsGrpcRequest({
          platformId,
          filter: {
            orderId,
            productIds,
          },
        });

        const singleServiceWalletsResponse = new GetListSingleServiceWalletsGrpcResponse(
          await lastValueFrom(this.clinicGrpcClient.getListSingleServiceWallets(getSingleServiceWalletsRequest)),
        );

        existingSingleServiceWallets.push(...(singleServiceWalletsResponse.singleServiceWallets || []));
      }

      if (comboIds.length > 0) {
        const getComboServiceWalletsRequest = new GetListComboServiceWalletsGrpcRequest({
          platformId,
          filter: {
            orderId,
            comboIds,
          },
        });

        const comboServiceWalletsResponse = new GetListComboServiceWalletsGrpcResponse(
          await lastValueFrom(this.clinicGrpcClient.getListComboServiceWalletsGrpc(getComboServiceWalletsRequest)),
        );

        existingComboServiceWallets.push(...(comboServiceWalletsResponse.comboServiceWallets || []));
      }

      // Tạo set các productId/comboId đã có service wallet để filter
      const existingSingleProductIds = new Set(existingSingleServiceWallets.map((w) => w.productId));
      const existingComboIds = new Set(existingComboServiceWallets.map((w) => w.comboId));

      // Log trạng thái hiện tại
      this.serviceWalletLogger.info('Service wallets check result', {
        orderId,
        platformId,
        existingSingleServiceWalletIds: existingSingleServiceWallets.map((w) => w.id),
        existingComboServiceWalletIds: existingComboServiceWallets.map((w) => w.id),
        existingSingleProductIds: Array.from(existingSingleProductIds),
        existingComboIds: Array.from(existingComboIds),
      });

      // Nếu tất cả đã có thì không cần tạo lại
      const allSingleExist = productIds.length === 0 || productIds.every((id) => existingSingleProductIds.has(id));
      const allComboExist = comboIds.length === 0 || comboIds.every((id) => existingComboIds.has(id));

      if (allSingleExist && allComboExist) {
        this.serviceWalletLogger.info('All service wallets already exist, skipping creation', {
          orderId,
          platformId,
        });
        return;
      }

      // Phát hiện thiếu service wallets - gửi thông báo lark
      const missingSingleProducts = productIds.filter((id) => !existingSingleProductIds.has(id));
      const missingCombos = comboIds.filter((id) => !existingComboIds.has(id));

      await this.sendMissingServiceWalletsNotificationToLark({
        orderId,
        platformId,
        orderCode: existedOrder.code,
        customerId: existedOrder.customerId,
        customerName: existedOrder.customerName,
        missingSingleProducts,
        missingCombos,
        existingSingleProductIds: Array.from(existingSingleProductIds),
        existingComboIds: Array.from(existingComboIds),
      });

      // Tạo lại service wallets từ order - chỉ tạo những cái chưa có
      // Code đã bị comment để chỉ gửi thông báo lark khi thiếu
      // Uncomment phần dưới nếu muốn tự động tạo lại service wallets
      // this.serviceWalletLogger.info('Some service wallets missing, creating missing ones', {
      //     orderId,
      //     platformId,
      //     orderCode: existedOrder.code,
      //     missingSingleProducts: productIds.filter((id) => !existingSingleProductIds.has(id)),
      //     missingCombos: comboIds.filter((id) => !existingComboIds.has(id)),
      //   });

      //   // Sử dụng payload nếu có, nếu không thì tạo lại từ order
      //   let listServiceWallets = payload?.listServiceWallets;

      //   if (!listServiceWallets) {
      //     const customerInfo = {
      //       customerId: existedOrder.customerId,
      //       customerName: existedOrder.customerName,
      //       customerPhone: existedOrder.customerPhone,
      //     };

      //     listServiceWallets = [];

      //     // Handle product combo service - chỉ tạo những combo chưa có
      //     if (orderItemsWithServiceProductCombos.length > 0) {
      //       const missingCombos = orderItemsWithServiceProductCombos.filter(
      //         (item) => !existingComboIds.has(item.productId),
      //       );

      //       if (missingCombos.length > 0) {
      //         const productCombosServiceWallets = missingCombos.flatMap((item) =>
      //           item.components?.map((component) => {
      //             if (!component.options || component.options.length === 0) return null;
      //             const selectedIndex = (typeof component.selectedIndex === 'number' && component.selectedIndex >= 0)
      //               ? component.selectedIndex
      //               : 0;
      //             const selectedOption = component.options[selectedIndex] || component.options[0];
      //             return {
      //               ...customerInfo,
      //               comboId: item.productId,
      //               comboName: item.productName,
      //               productId: selectedOption.productId,
      //               productName: selectedOption.productName,
      //               availableQuantity: selectedOption.quantity * item.quantity,
      //               doctorNotes: item.doctorNotes,
      //               adviceNurse: item.adviceNurse,
      //               orderId: existedOrder.id,
      //             };
      //           }).filter(Boolean) || [],
      //         );

      //         listServiceWallets.push(...productCombosServiceWallets);
      //       }
      //     }

      //     // Handle product service - chỉ tạo những product chưa có
      //     if (orderItemsWithServiceProducts.length > 0) {
      //       const missingSingleProducts = orderItemsWithServiceProducts.filter(
      //         (item) => !existingSingleProductIds.has(item.productId),
      //       );

      //       if (missingSingleProducts.length > 0) {
      //         const productServiceWallets = missingSingleProducts.map((item) => ({
      //           ...customerInfo,
      //           productId: item.productId,
      //           productName: item.productName,
      //           availableQuantity: item.quantity,
      //           doctorNotes: item.doctorNotes,
      //           adviceNurse: item.adviceNurse,
      //           orderId: existedOrder.id,
      //         }));

      //         listServiceWallets.push(...productServiceWallets);
      //       }
      //     }
      //   } else {
      //     // Nếu có payload, filter để chỉ lấy những service wallets chưa có
      //     listServiceWallets = listServiceWallets.filter((wallet) => {
      //       // Nếu là combo service wallet
      //       if (wallet.comboId) {
      //         return !existingComboIds.has(wallet.comboId);
      //       }
      //       // Nếu là single service wallet
      //       return !existingSingleProductIds.has(wallet.productId);
      //     });
      //   }

      //   if (listServiceWallets.length > 0) {
      //     const createServiceWalletsBody = new CreateServiceWalletsRequest({
      //       platformId,
      //       prescriptionCode: payload?.prescriptionCode || existedOrder.referenceCode,
      //       body: listServiceWallets,
      //     });

      //     const createdServiceWallets = this.clinicGrpcClient.createServiceWallets(createServiceWalletsBody);
      //     const result = new CreateServiceWalletsResponse(await lastValueFrom(createdServiceWallets));

      //     this.serviceWalletLogger.info('Service wallets created successfully from order', {
      //       orderId,
      //       platformId,
      //       orderCode: existedOrder.code,
      //       createdServiceWalletIds: result.createdServiceWalletIds,
      //       createdCount: listServiceWallets.length,
      //     });
      //   } else {
      //     this.serviceWalletLogger.info('No missing service wallets to create', {
      //       orderId,
      //       platformId,
      //     });
      //   }
      // } catch (error) {
      //   this.serviceWalletLogger.error('Failed to check and create service wallets', {
      //     orderId,
      //     platformId,
      //     error: error.message,
      //     stack: error.stack,
      //   });
    } catch (error) {
      this.serviceWalletLogger.error('Failed to check and create service wallets', {
        orderId,
        platformId,
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  async testSendMissingServiceWalletsNotificationToLark(params: {
    orderId: number;
    platformId: number;
    orderCode: string;
    customerId: number;
    customerName: string;
    missingSingleProducts: number[];
    missingCombos: number[];
    existingSingleProductIds: number[];
    existingComboIds: number[];
  }) {
    return this.sendMissingServiceWalletsNotificationToLark(params);
  }

  private async sendMissingServiceWalletsNotificationToLark(params: {
    orderId: number;
    platformId: number;
    orderCode: string;
    customerId: number;
    customerName: string;
    missingSingleProducts: number[];
    missingCombos: number[];
    existingSingleProductIds: number[];
    existingComboIds: number[];
  }) {
    try {
      const {
        orderId,
        platformId,
        orderCode,
        customerId,
        customerName,
        missingSingleProducts,
        missingCombos,
        existingSingleProductIds,
        existingComboIds,
      } = params;

      const getChannelsResponse = await this.larkService.getChannels({
        params: {
          page_size: 100,
        },
      });

      const missingCount = missingSingleProducts.length + missingCombos.length;
      const existingCount = existingSingleProductIds.length + existingComboIds.length;

      const messageContent = {
        header: {
          template: 'orange',
          title: {
            tag: 'plain_text',
            content: '⚠️ Service Wallets Missing',
          },
        },
        elements: [
          {
            tag: 'markdown',
            content:
              `**Order ID**: ${orderId}\n` +
              `**Order Code**: ${orderCode}\n` +
              `**Platform ID**: ${platformId}\n` +
              `**Customer**: ${customerName} (ID: ${customerId})\n`,
          },
          {
            tag: 'hr',
          },
          {
            tag: 'markdown',
            content:
              `**Missing Service Wallets**: ${missingCount}\n` +
              (missingSingleProducts.length > 0
                ? `- Missing Single Products: ${missingSingleProducts.join(', ')}\n`
                : '') +
              (missingCombos.length > 0 ? `- Missing Combos: ${missingCombos.join(', ')}\n` : ''),
          },
          {
            tag: 'hr',
          },
          {
            tag: 'markdown',
            content:
              `**Existing Service Wallets**: ${existingCount}\n` +
              (existingSingleProductIds.length > 0
                ? `- Existing Single Products: ${existingSingleProductIds.join(', ')}\n`
                : '') +
              (existingComboIds.length > 0 ? `- Existing Combos: ${existingComboIds.join(', ')}\n` : ''),
          },
          {
            tag: 'hr',
          },
          {
            tag: 'markdown',
            content: `**Time**: ${moment().tz(TIMEZONE_VN).format('YYYY-MM-DD HH:mm:ss')}\n`,
          },
        ],
      };

      await Promise.all(
        getChannelsResponse.data?.items.map(async (channel) => {
          this.serviceWalletLogger.info(`Sending missing service wallets notification to channel ${channel.chat_id}`);

          await this.larkService.sendMessage({
            data: {
              receive_id: channel.chat_id,
              content: JSON.stringify(messageContent),
              msg_type: 'interactive',
            },
            params: {
              receive_id_type: 'chat_id',
            },
          });

          this.serviceWalletLogger.info(`Sent missing service wallets notification to channel ${channel.chat_id}`);
        }) || [],
      );
    } catch (error) {
      this.serviceWalletLogger.error('Failed to send missing service wallets notification to Lark', {
        params,
        error: error.message,
        stack: error.stack,
      });
    }
  }

  private async groupOrderItemsByProductType(existedOrder: any) {
    const existedOrderItems = JSON.parse(JSON.stringify(existedOrder.orderItems ?? []));
    const orderItemsWithServiceProducts = [];
    const orderItemsWithServiceProductCombos = [];

    existedOrderItems.forEach((item) => {
      switch (item.productTypeName) {
        case ProductTypeNames.SERVICE:
          {
            const existingIndex = orderItemsWithServiceProducts.findIndex((entry) => entry.productId === item.productId);
            if (existingIndex > -1) {
              orderItemsWithServiceProducts[existingIndex].quantity += item.quantity;
            } else {
              orderItemsWithServiceProducts.push(item);
            }
            break;
          }
        case ProductTypeNames.COMBO_SERVICE:
          {
            const existingIndex = orderItemsWithServiceProductCombos.findIndex((entry) => entry.productId === item.productId);
            if (existingIndex > -1) {
              orderItemsWithServiceProductCombos[existingIndex].quantity += item.quantity;
            } else {
              orderItemsWithServiceProductCombos.push(item);
            }
            break;
          }
        default:
          break;
      }
    });

    return {
      orderItemsWithServiceProducts,
      orderItemsWithServiceProductCombos,
    };
  }
}
