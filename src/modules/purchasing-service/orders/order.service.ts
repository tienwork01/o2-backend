/* eslint-disable no-restricted-syntax */
import {
  COMMON_CONSTANT, Errors, ImportTypeNames, ExportTypeNames,
  WAREHOUSE_ORDER_NAMES,
} from '@n-constants';
import { EXPORT_PURCHASING_ORDER_MAPPING, EXPORT_PURCHASING_ORDER_RETURN_MAPPING } from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import {
  GetListProductByIdsRequest, GetListProductByIdsResponse,
  GetListProductPhysicalAndComboPhysicalRequest,
  GetListProductPhysicalAndComboPhysicalResponse,
  GetListVatByIdsRequest,
  GetListVatByIdsResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import {
  CreateImportRequestRequest, GetImportRequestByReferenceCodeRequest, GetImportRequestByReferenceCodeResponse, CreateExportRequestRequest,
  CancelImportRequestRequest,
  CancelExportRequestRequest,
} from '@n-protos/gen/src/protos/warehouse-services_pb';
import { generateCode, makePaginationResponse } from '@n-utils';
import { mapKeys } from '@n-utils/map-key.util';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  CategoryType, PurchasingConfigurationType, PurchasingOrderStatus, PurchasingOrderType, PurchasingServiceOrderItem, PurchasingServiceStockLimit,
  type PurchasingServiceOrder,
} from '@prisma/client';
import { firstValueFrom } from 'rxjs';

import moment from 'moment-timezone';
import { CategoryRepository } from '../categories/categories.repository';
import { ConfigurationRepository } from '../configurations/configuration.repository';
import { PriceRepository } from '../prices/price.repository';
import { StockLimitRepository } from '../stock-limits/stock-limit.repository';
import { StockLimitService } from '../stock-limits/stock-limit.service';
import { SupplierRepository } from '../suppliers/supplier.repository';
import { CreateOrderDto, CreateOrderItemParams, ImportOrderDto } from './dtos/create-order.dto';
import { DownloadTemplateOrderDto, type DownloadTemplateOrderParams } from './dtos/download-template-order.dto';
import { FilterPurchasingOrderDto, FilterPurchasingOrderParams } from './dtos/filter-purchasing-order.dto';
import { GetPriceInfoDto } from './dtos/get-price-info.dto';
import { UpdateOrderDto } from './dtos/update-price.dto';
import { OrderRepository } from './order.repository';

@Injectable()
export class OrderService {
  private productGrpcClient;

  private warehouseGrpcClient;

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly priceRepository: PriceRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly supplierRepository: SupplierRepository,
    protected readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly configurationRepository: ConfigurationRepository,
    private readonly stockLimitRepository: StockLimitRepository,
    private readonly stockLimitService: StockLimitService,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject('WAREHOUSE_GRPC_SERVICE') private readonly warehouseGrpc: ClientGrpc,
  ) {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
    this.warehouseGrpcClient = this.warehouseGrpc.getService('WarehouseServices');
  }

  private isToday(date: Date) {
    const today = moment().tz(TIMEZONE_VN).startOf('day');
    const checkDate = moment(date).tz(TIMEZONE_VN).startOf('day');

    return today.isSame(checkDate, 'day');
  }

  async getPriceInfo(platformId: number, data: GetPriceInfoDto[]) {
    const priceInfo = await this.priceRepository.getPriceByProductSkuAndSupplierId(
      platformId,
      data.map((item) => ({
        sku: item.sku,
        supplierId: item.supplierId,
      })),
    );

    const priceInfoMap = new Map<string, GetPriceInfoDto>();
    data.forEach((item) => {
      priceInfoMap.set(item.sku, item);
    });

    return priceInfo.map((item) => ({
      ...item,
      quantity: priceInfoMap.get(item.sku).quantity,
      priceWithVat: priceInfoMap.get(item.sku).priceWithVat,
      priceAfterVat: item.price * (1 - item.vatRate),
    }));
  }

  async findAll(platformId: number, filter: FilterPurchasingOrderDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.orderRepository.findAll(platformId, filter);
    const { count } = await this.orderRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async updateOrder(platformId: number, id: number, { items, ...rest }: UpdateOrderDto) {
    const order = await this.orderRepository.getById(platformId, id, {
      items: true,
    });

    if (!order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    const orderByCode = await this.orderRepository.findByCode(platformId, rest.code);
    if (orderByCode && orderByCode.code !== order.code) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_CODE_EXIST);
    }

    if (order.status !== PurchasingOrderStatus.DRAFT) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_NOT_ALLOW_UPDATE);
    }

    const findOrderByCode = await this.orderRepository.findByCode(platformId, rest.code ?? order.code);
    if (findOrderByCode && findOrderByCode.id !== order.id) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_CODE_EXIST);
    }

    const { items: oldItems } = order;

    const vatIds = [...new Set(items.map((item) => item.vatId))];
    const findVatsRequest = new GetListVatByIdsRequest({
      platformId,
      ids: vatIds,
    });
    const findVats = await this.productGrpcClient.getListVatByIds(findVatsRequest);
    const { vats } = new GetListVatByIdsResponse(await firstValueFrom(findVats));
    if (vats.length !== vatIds.length) {
      throw new BaseException(Errors.PURCHASING.PRICE.VAT_NOT_FOUND);
    }

    if (!rest.code || rest.code.trim() === '') {
      const { PURCHASING_ORDER_CODE_PREFIX } = COMMON_CONSTANT;
      rest.code = generateCode(PURCHASING_ORDER_CODE_PREFIX);
    }

    const listOrderItems = items.map((item, index) => ({
      ...item,
      itemLineId: item.itemLineId || index + 1,
      // platformId,
    }));

    let originalOrderItems: PurchasingServiceOrderItem[] = [];
    let originalOrderId: number;

    if (order.orderType === PurchasingOrderType.POR) {
      const originalOrder = await this.getOriginalOrder(platformId, order.referenceCode);
      originalOrderItems = originalOrder?.items || [];
      originalOrderId = originalOrder.id;

      await this.validateReturnedQuantities(platformId, order.referenceCode, listOrderItems, originalOrderItems, oldItems);
    }

    const result = await this.txHost.withTransaction(async () => {
      let totalAmount = 0;

      if (order.orderType === PurchasingOrderType.PO) {
        totalAmount = items.reduce((acc, item) => {
          const discount = item.discountAmount > 0 ? item.discountAmount : (item.discountRate * item.actualPrice) / 100;

          return acc + (item.actualPrice - discount) * item.quantity;
        }, 0);
      } else {
        totalAmount = items.reduce((acc, item) => {
          const discount = item.discountAmount > 0 ? item.discountAmount : (item.discountRate * item.actualPrice) / 100;

          return acc + (item.actualAmount ?? (((item.actualPercent ?? 0) * (item.actualPrice - discount)) * item.quantity));
        }, 0);
      }

      const updatedOrder = await this.orderRepository.updateOrder(
        platformId,
        id,
        {
          ...rest,
          totalAmount,
        },
        listOrderItems,
      );

      if (order.orderType === PurchasingOrderType.POR) {
        await this.updateReturnedQuantityInOrderItemsInPOWhenCreatePOR(originalOrderId, listOrderItems, originalOrderItems, oldItems);

        await this.updateReturnedQuantityInOrderItemsInPOR(id, listOrderItems);
      }

      return updatedOrder;
    });

    if (result.orderType === PurchasingOrderType.POR) {
      await this.updateReturnedQuantity(platformId, result.referenceCode);
    }

    return result;
  }

  async create(creatorUser: GetUserDto, data: CreateOrderDto) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;
    const {
      items, supplierId, warehouseId, orderType = PurchasingOrderType.PO, ...rest
    } = data;

    const checkSupplierExist = await this.supplierRepository.findById(platformId, supplierId);
    if (!checkSupplierExist) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.SUPPLIER_NOT_FOUND);
    }
    const checkWarehouseExist = await this.categoryRepository.checkCategoriesExistence([warehouseId], platformId);
    if (!checkWarehouseExist) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    if (!rest.code || rest.code.trim() === '') {
      const { PURCHASING_ORDER_CODE_PREFIX, PURCHASING_ORDER_RETURN_CODE_PREFIX } = COMMON_CONSTANT;
      data.code = generateCode(orderType === PurchasingOrderType.PO ? PURCHASING_ORDER_CODE_PREFIX : PURCHASING_ORDER_RETURN_CODE_PREFIX);
    }

    const order = await this.orderRepository.findByCode(platformId, data.code);
    if (order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_CODE_EXIST);
    }

    const uniqueProductIds = [...new Set(items.map((item) => item.productId))];

    if (uniqueProductIds.length) {
      const getListProductByIdsRequest = new GetListProductByIdsRequest({
        platformId,
        ids: uniqueProductIds,
      });

      const getListProductByIds = this.productGrpcClient.getListProductByIds(getListProductByIdsRequest);

      const getListProductByIdsResponse = new GetListProductByIdsResponse(await firstValueFrom(getListProductByIds));

      if (getListProductByIdsResponse.products.length !== uniqueProductIds.length) {
        throw new BaseException(Errors.PURCHASING.ORDER.SOME_PRODUCTS_NOT_FOUND);
      }
    } else {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_EMPTY);
    }

    const checkUomExist = await this.categoryRepository.checkCategoriesExistence([...new Set(items.map((item) => item.uomId))], platformId);

    if (!checkUomExist) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const findVatsRequest = new GetListVatByIdsRequest({
      platformId,
      ids: items.map((item) => item.vatId),
    });
    const findVats = await this.productGrpcClient.getListVatByIds(findVatsRequest);
    const { vats } = new GetListVatByIdsResponse(await firstValueFrom(findVats));

    if (items.some((item) => !vats.find((vat) => vat.id === item.vatId))) {
      throw new BaseException(Errors.PURCHASING.PRICE.VAT_NOT_FOUND);
    }

    const listItems = items.map((item, index) => ({
      ...item,
      itemLineId: item.itemLineId || index + 1,
    }));

    let originalOrderItems: PurchasingServiceOrderItem[] = [];
    let originalOrderId: number;

    let referenceName: string;

    // console.log(or)

    if (orderType === PurchasingOrderType.POR) {
      const originalOrder = await this.getOriginalOrder(platformId, data.referenceCode);
      referenceName = originalOrder?.name;
      originalOrderItems = originalOrder?.items || [];
      originalOrderId = originalOrder.id;

      await this.validateReturnedQuantities(platformId, data.referenceCode, listItems, originalOrderItems);
    }

    const result = await this.txHost.withTransaction(async () => {
      let totalAmount = 0;

      if (orderType === PurchasingOrderType.PO) {
        totalAmount = items.reduce((acc, item) => {
          const discount = item.discountAmount > 0 ? item.discountAmount : (item.discountRate * item.actualPrice) / 100;

          return acc + (item.actualPrice - discount) * item.quantity;
        }, 0);
      } else {
        totalAmount = items.reduce((acc, item) => {
          const discount = item.discountAmount > 0 ? item.discountAmount : (item.discountRate * item.actualPrice) / 100;

          return acc + (item.actualAmount ?? (((item.actualPercent ?? 0) * (item.actualPrice - discount)) * item.quantity));
        }, 0);
      }

      const createdOrder = await this.orderRepository.create({
        ...rest,
        code: data.code,
        status: PurchasingOrderStatus.DRAFT,
        orderType,
        totalAmount,
        warehouseId,
        supplierId,
        creatorId,
        creatorName,
        platformId,
        referenceName,
      }, listItems);

      if (orderType === PurchasingOrderType.POR) {
        await this.updateReturnedQuantityInOrderItemsInPOWhenCreatePOR(originalOrderId, listItems, originalOrderItems);

        await this.updateReturnedQuantityInOrderItemsInPOR(createdOrder.id, listItems);
      }

      return createdOrder;
    });

    if (orderType === PurchasingOrderType.POR) {
      await this.updateReturnedQuantity(platformId, result.referenceCode);
    }

    return result;
  }

  async getTemplate() {
    return [
      {
        sku: '2313',
        productName: 'Ekseption Niacin 5% + Hyaluronic 2% 75ml (T)',
        actualPrice: 100000,
        quantity: 10,
      },
      {
        sku: '2313',
        productName: 'Ekseption Niacin 5% + Hyaluronic 2% 75ml (T)',
        actualPrice: 100000,
        quantity: 10,
      },
      {
        sku: '2313',
        productName: 'Ekseption Niacin 5% + Hyaluronic 2% 75ml (T)',
        actualPrice: 100000,
        quantity: 10,
      },
      {
        sku: '2313',
        productName: 'Ekseption Niacin 5% + Hyaluronic 2% 75ml (T)',
        actualPrice: 100000,
        quantity: 10,
      },
      {
        sku: '2313',
        productName: 'Ekseption Niacin 5% + Hyaluronic 2% 75ml (T)',
        actualPrice: 100000,
        quantity: 10,
      },
    ];
  }

  async export(platformId: number, filter: FilterPurchasingOrderParams, limit: number, offset: number) {
    if (!filter.orderType) {
      return [];
    }

    const orders = await this.orderRepository.export(platformId, filter, limit, offset);

    const data = orders.map((item, index) => {
      let discountType = '';

      if (item.discountAmount) {
        discountType = 'Tiền';
      } else if (item.discountRate) {
        discountType = '%';
      }

      let priceAfterDiscount = item.actualPrice;

      if (item.discountAmount) {
        priceAfterDiscount = item.actualPrice - item.discountAmount;
      } else if (item.discountRate) {
        priceAfterDiscount = Number((item.actualPrice - ((item.actualPrice * item.discountRate) / 100)).toFixed(2));
      }

      let discountValue = 0;
      if (item.discountAmount) {
        discountValue = item.discountAmount;
      } else if (item.discountRate) {
        discountValue = item.discountRate;
      }

      return {
        index: offset + index + 1,
        code: item.code,
        name: item.name,
        warehouse: item.warehouseName,
        supplier: item.supplierName,
        totalAmount: Math.round(Number(item.totalAmount) * 100) / 100,
        creator: item.creatorName,
        createdAt: moment(item.createdAt).format('DD/MM/YYYY'),
        sendDate: item.sendDate ? moment(item.sendDate).format('DD/MM/YYYY') : '',
        sku: item.sku,
        product: item.productName,
        sellingPrice: Number(item.sellingPrice),
        actualPriceBeforeVat: Number(Math.round((item.actualPrice ?? 0) / (1 + (item.vatRate ?? 0)))),
        vat: `${item.vatRate * 100}%`,
        actualPrice: Number(item.actualPrice ?? item.sellingPrice),
        quantityPurchased: Number(item.quantityPurchased || 0),
        previousReturnQuantity: Number(item.returnedQuantity || 0),
        discountType,
        discountValue,
        quantity: Number(item.quantity),
        priceAfterDiscount,
        totalPrice: Number(priceAfterDiscount * item.quantity),
        actualRefundAmount: Number(item.actualPercent ? priceAfterDiscount * item.actualPercent * Number(item.quantity || 0) : item.actualAmount),
        refundAmount: item.actualPercent
          ? `${(item.actualPercent * 100).toFixed(2)}%`
          : Number(item.actualAmount || 0),
        referenceCode: item.referenceCode,
      };
    });

    const mapping = filter.orderType === PurchasingOrderType.POR ? EXPORT_PURCHASING_ORDER_RETURN_MAPPING : EXPORT_PURCHASING_ORDER_MAPPING;
    const mappedData = data.map((one) => mapKeys(one, mapping));

    return mappedData;
  }

  async updateOrderItemPrices(platformId: number, orderId: number) {
    const orderExists = await this.orderRepository.findById(platformId, orderId);

    if (!orderExists) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    const orderItems = await this.orderRepository.findOrderItemsWithNewPrices(platformId, orderId);

    const itemsWithNewPrice = orderItems.filter((item) => item.newPrice);
    const itemsWithoutNewPrice = orderItems.filter((item) => !item.newPrice);

    if (itemsWithNewPrice.length > 0) {
      await this.orderRepository.updateOrderItemNewPrice(itemsWithNewPrice);
    }

    if (itemsWithoutNewPrice.length > 0) {
      await this.orderRepository.deactivateOrderItems(
        platformId,
        itemsWithoutNewPrice.map((item) => item.orderItemId),
      );
    }

    return true;
  }

  async getOrder(platformId: number, id: number) {
    const order = await this.orderRepository.findById(platformId, id);

    if (!order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    return order;
  }

  async getDetailsByCode(platformId: number, code: string) {
    const order = await this.orderRepository.getDetailsByCode(platformId, code);

    if (!order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    return order;
  }

  async getForTemplate(platformId: number, query: DownloadTemplateOrderParams) {
    let stockLimits: PurchasingServiceStockLimit[];

    const warehouses = (await this.categoryRepository.getCategories(platformId, CategoryType.warehouse))
      .filter((item) => !item.name.toLowerCase().includes('test'));

    const orderedWarehouses = warehouses.sort((a, b) => {
      const aIndex = WAREHOUSE_ORDER_NAMES.indexOf(a.name);
      const bIndex = WAREHOUSE_ORDER_NAMES.indexOf(b.name);

      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;

      return aIndex - bIndex;
    });

    const suppliers = await this.supplierRepository.getForTemplate(platformId);
    const prices = await this.priceRepository.findAll(
      platformId,
      {
        start: moment().tz(TIMEZONE_VN).startOf('day').toDate(),
        end: moment().tz(TIMEZONE_VN).endOf('day').toDate(),
        sortBy: 'product',
        sortDirection: 'asc',
        status: 'active',
      },
    );

    const getListProductPhysicalAndComboPhysicalRequest = new GetListProductPhysicalAndComboPhysicalRequest({
      platformId,
    });
    const getListProductPhysicalAndComboPhysical = await this.productGrpcClient.getListProductPhysicalAndComboPhysical(getListProductPhysicalAndComboPhysicalRequest);
    const { products } = new GetListProductPhysicalAndComboPhysicalResponse(await firstValueFrom(getListProductPhysicalAndComboPhysical));

    const configurations = await this.configurationRepository.findLatestByNameAndDate(
      platformId,
      PurchasingConfigurationType.NUMBER_OF_DAYS_TO_CALCULATE_SALES_SPEED,
      query.date,
    );
    const numberOfDaysToCalculateSalesSpeed = configurations?.value || 30;

    const isToday = this.isToday(query.date);
    if (isToday) {
      stockLimits = await this.stockLimitService.getDataToday(platformId);
    } else {
      stockLimits = await this.stockLimitRepository.getByDate(platformId, query.date);
    }

    const summaryOrders = products.map((product) => {
      const productPrices = prices.filter((item) => item.productId === product.id);

      return {
        sku: product.sku,
        productName: product.name,
        brandName: product.brandName,
        packagingSpecificationNumber: product.packagingSpecificationNumber,
        isActive: product.isActive,
        suppliers: productPrices.map((item) => ({
          id: item.supplierId,
          name: item.supplierName,
        })),
        numberOfDaysToCalculateSalesSpeed,
        stockLimits: orderedWarehouses.map((warehouse) => {
          const stockLimit = stockLimits?.find((item) => item.productId === product.id && item.warehouseId === warehouse.id);
          const soldQuantity = stockLimit?.soldQuantity || 0;
          const physicalQuantity = stockLimit?.physicalQuantity || 0;
          const quantityImport = stockLimit?.quantityToImport || 0;
          const quantityExport = stockLimit?.quantityToExport || 0;
          const exportedSkinCareQuantity = stockLimit?.exportedSkinCareQuantity || 0;
          const quantityNeeded = soldQuantity - (physicalQuantity + quantityImport - quantityExport);

          return {
            warehouseId: warehouse.id,
            warehouseName: warehouse.name,
            soldQuantity,
            physicalQuantity,
            quantityImport,
            quantityExport,
            exportedSkinCareQuantity,
            quantityNeeded,
          };
        }),
      };
    });

    const filteredSummaryOrders = summaryOrders.filter((item) => {
      if (item.isActive) return true;

      return item.stockLimits.some((stockLimit) => stockLimit.physicalQuantity > 0);
    });

    return {
      warehouses,
      prices,
      suppliers,
      summaryOrders: filteredSummaryOrders,
    };
  }

  async getOrderByCode(platformId: number, code: string) {
    const order = await this.orderRepository.findByCode(platformId, code);

    if (!order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    return order;
  }

  async getOrderByCodeGrpc(platformId: number, code: string) {
    const order = await this.orderRepository.findByCode(platformId, code);

    return order;
  }

  async sendOrder(creatorUser: GetUserDto, id: number) {
    const { platformId } = creatorUser;

    const order = await this.orderRepository.findById(platformId, id);

    if (!order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    if (order.status !== PurchasingOrderStatus.DRAFT) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_NOT_ALLOW_SEND);
    }

    const importTypes = await this.categoryRepository.getCategories(platformId, CategoryType.import_type);

    const requestType = importTypes.find((item) => item.name === ImportTypeNames.FROM_SUPPLIER);

    if (!requestType) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const updatedOrder = await this.orderRepository.updateOrderStatus(platformId, id, PurchasingOrderStatus.SENT);

    await this.orderRepository.updateOrderSendDate(platformId, id, moment().tz(TIMEZONE_VN).toDate());

    const importRequestBody = new CreateImportRequestRequest({
      creatorUser,
      body: {
        referenceCode: order.code,
        typeId: requestType.id,
        warehouseId: order.warehouseId,
        note: 'Auto create import request from purchasing order',
        items: order.items.sort((a, b) => a.itemLineId - b.itemLineId).map((item, index) => ({
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          uomId: item.uomId,
          uomName: item.uomName,
          lineItemId: index + 1,
          requestedQuantity: item.quantity,
        })),
      },
    });

    const importRequest = this.warehouseGrpcClient.createImportRequest(importRequestBody);

    try {
      await firstValueFrom(importRequest);
      return updatedOrder;
    } catch (error) {
      await this.orderRepository.updateOrderStatus(platformId, id, PurchasingOrderStatus.DRAFT);
      throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_CREATE_FAILED);
    }
  }

  async confirmPurchaseReturnOrder(creatorUser: GetUserDto, id: number) {
    const { platformId } = creatorUser;

    const order = await this.orderRepository.findById(platformId, id);

    if (!order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    if (order.status !== PurchasingOrderStatus.DRAFT) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_NOT_ALLOW_SEND);
    }

    if (order.orderType !== PurchasingOrderType.POR) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_NOT_ALLOW_SEND);
    }

    const exportTypes = await this.categoryRepository.getCategories(platformId, CategoryType.export_type);
    const requestType = exportTypes.find((item) => item.name === ExportTypeNames.RETURN_TO_SUPPLIER);

    if (!requestType) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const updatedOrder = await this.orderRepository.updateOrderStatus(platformId, id, PurchasingOrderStatus.WAITING_FOR_EXPORT);

    const sendDate = moment().tz(TIMEZONE_VN).toDate();
    await this.orderRepository.updateOrderSendDate(platformId, id, sendDate);

    const exportRequestBody = new CreateExportRequestRequest({
      creatorUser,
      body: {
        referenceCode: order.code,
        typeId: requestType.id,
        warehouseId: order.warehouseId,
        note: 'Auto create export request from purchase return order',
        items: order.items.sort((a, b) => a.itemLineId - b.itemLineId).map((item, index) => ({
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          uomId: item.uomId,
          uomName: item.uomName,
          lineItemId: index + 1,
          requestedQuantity: item.quantity,
        })),
      },
    });

    const exportRequest = this.warehouseGrpcClient.createExportRequest(exportRequestBody);

    try {
      await firstValueFrom(exportRequest);
      await this.updateReturnedQuantity(platformId, order.referenceCode, sendDate);
      return updatedOrder;
    } catch (error) {
      await this.orderRepository.updateOrderStatus(platformId, id, PurchasingOrderStatus.DRAFT);
      throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_CREATE_FAILED);
    }
  }

  protected async updateReturnedQuantity(platformId: number, referenceCode: string, sendDate?: Date) {
    // Lấy tổng số lượng đã gửi trước đó
    const sentReturns = await this.orderRepository.findMany({
      where: {
        platformId,
        referenceCode,
        ...(sendDate && {
          sendDate: {
            lte: sendDate,
          },
        }),
        status: {
          notIn: [PurchasingOrderStatus.CANCELED, PurchasingOrderStatus.DRAFT, PurchasingOrderStatus.WAITING_FOR_EXPORT],
        },
      },
      include: { items: true },
      orderBy: {
        sendDate: 'desc',
      },
    });

    const sentMap = new Map<string, number>();
    for (const order of sentReturns) {
      for (const item of (order as PurchasingServiceOrder & { items: PurchasingServiceOrderItem[] }).items) {
        const key = `${item.productId}-${item.itemLineId}`;
        sentMap.set(key, (sentMap.get(key) || 0) + item.quantity);
      }
    }

    // Cập nhật số lượng trả trước đó của đơn vừa gửi NCC
    if (sendDate) {
      const matchingOrders = sentReturns?.find((o) => o.sendDate === sendDate) as PurchasingServiceOrder & { items: PurchasingServiceOrderItem[] };

      if (Array.isArray(matchingOrders?.items)) {
        for (const item of matchingOrders.items) {
          const key = `${item.productId}-${item.itemLineId}`;
          const previousQuantity = (sentMap.get(key) || 0) - item.quantity;
          await this.orderRepository.updateOrderItem({
            where: { id: item.id },
            data: { returnedQuantity: previousQuantity },
          });
        }
      }
    }

    // Lấy danh sách đơn trả, sắp xếp theo `createdAt`
    const unsentReturns: any = await this.orderRepository.findMany({
      where: {
        referenceCode,
        // sendDate: null,
        status: {
          not: PurchasingOrderStatus.CANCELED,
        },
      },
      orderBy: [
        {
          status: 'desc',
        },
        {
          sendDate: {
            sort: 'asc',
            nulls: 'last',
          },
        },
        { createdAt: 'asc' },
      ],
      include: { items: true },
    });

    const statusPriority = [
      PurchasingOrderStatus.FULLY_EXPORTED,
      PurchasingOrderStatus.PARTIALLY_EXPORTED_CLOSED,
      PurchasingOrderStatus.PARTIALLY_EXPORTED_OPEN,
      PurchasingOrderStatus.WAITING_FOR_EXPORT,
      PurchasingOrderStatus.DRAFT,
    ];

    unsentReturns.sort((a, b) => {
      const statusA = statusPriority.indexOf(a.status);
      const statusB = statusPriority.indexOf(b.status);

      if (statusA !== statusB) {
        return statusA - statusB;
      }

      // Nếu cùng trạng thái, so sánh sendDate (ưu tiên ngày gửi sớm hơn)
      const dateA = a.sendDate ? new Date(a.sendDate).getTime() : Infinity;
      const dateB = b.sendDate ? new Date(b.sendDate).getTime() : Infinity;

      return dateA - dateB;
    });

    const returnQuantityMap = new Map<string, number>();

    // Cập nhật returned_quantity theo lũy tiến
    for (const order of unsentReturns) {
      // eslint-disable-next-line no-unsafe-optional-chaining
      for (const item of order?.items) {
        const key = `${item.productId}-${item.itemLineId}`;
        const previousQuantity = returnQuantityMap.get(key) ?? 0;

        const updatedReturnedQuantity = previousQuantity + item.quantity;
        returnQuantityMap.set(key, updatedReturnedQuantity);

        await this.orderRepository.updateOrderItem({
          where: { id: item.id },
          data: { returnedQuantity: previousQuantity },
        });
      }
    }
  }

  async updateOrderStatus(platformId: number, code: string, status: PurchasingOrderStatus) {
    const order = await this.orderRepository.findByCode(platformId, code);

    if (!order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    await this.orderRepository.updateOrderStatus(platformId, order.id, status);

    return order;
  }

  async createMany(creatorUser: GetUserDto, data: ImportOrderDto[]) {
    const successData = [];
    const errorData = [];

    const supplierIds = data?.filter((i) => i.supplierId)?.map((i) => i.supplierId);

    const [warehouses, suppliers] = await Promise.all([
      this.categoryRepository.getCategories(creatorUser.platformId, 'warehouse'),
      this.supplierRepository.findByIds(creatorUser.platformId, supplierIds),
    ]);

    const allSkus = data?.flatMap((item) => item.items?.filter((i) => i.productSku)?.map((i) => (typeof i.productSku === 'string' ? i.productSku : (i.productSku as number).toString())));
    const productSkus = [...new Set(allSkus)];
    const productPricesBySkus = await this.priceRepository.findApplicablePrice(creatorUser.platformId, {
      skus: productSkus,
      supplierIds,
    });

    // eslint-disable-next-line no-restricted-syntax
    for await (const order of data) {
      try {
        const errorMessages: {
          order: string[];
          orderItems: Record<number, string[]>;
        } = {
          order: [],
          orderItems: {},
        };

        const {
          items, supplierId, warehouseId, code,
        } = order;

        if (!supplierId) {
          errorMessages.order.push(Errors.PURCHASING.SUPPLIER.SUPPLIER_NOT_FOUND.message);
        } else {
          const supplier = suppliers.find((s) => s.id === supplierId);
          if (!supplier) {
            errorMessages.order.push(Errors.PURCHASING.SUPPLIER.SUPPLIER_NOT_FOUND.message);
          }
        }

        if (!warehouseId) {
          errorMessages.order.push(Errors.CATEGORY.CATEGORY_NOT_FOUND.message);
        } else {
          const warehouse = warehouses.find((w) => w.id === warehouseId);
          if (!warehouse) {
            errorMessages.order.push(Errors.CATEGORY.CATEGORY_NOT_FOUND.message);
          }
        }

        let formattedCode = code;
        if (!code || code.trim() === '') {
          const { PURCHASING_ORDER_CODE_PREFIX } = COMMON_CONSTANT;
          formattedCode = generateCode(PURCHASING_ORDER_CODE_PREFIX);
        }

        const existingOrder = await this.orderRepository.findByCode(creatorUser.platformId, formattedCode);
        if (existingOrder) {
          errorMessages.order.push(Errors.PURCHASING.ORDER.ORDER_CODE_EXIST.message);
        }

        // Validate items
        items.forEach((i) => {
          errorMessages.orderItems[i.index] = [];
          if (!i?.productSku) {
            errorMessages.orderItems[i.index].push(Errors.PRODUCT.SKU_INVALID.message);
          }
          if (!i?.quantity || i?.quantity <= 0) {
            errorMessages.orderItems[i.index].push(Errors.PRODUCT.PRODUCT_QUANTITY_INVALID.message);
          }
        });

        // Map items with product details
        const customItems = items.map((i) => {
          const findProductBySku = productPricesBySkus.find(
            (product) => product.sku === (typeof i?.productSku === 'string' ? i?.productSku : (i?.productSku as number)?.toString())
              && product.supplierId === supplierId,
          );
          if (!findProductBySku) {
            errorMessages.orderItems[i.index].push(Errors.PRODUCT.SKU_INVALID.message);
            return null;
          }

          const sellingPrice = i?.sellingPrice ?? findProductBySku?.priceAfterVat;

          return {
            productId: findProductBySku?.productId,
            productName: findProductBySku?.productName,
            sku: findProductBySku?.sku,
            uomId: findProductBySku?.uomId,
            vatId: findProductBySku?.vatId,
            vatName: findProductBySku?.vatName,
            vatRate: findProductBySku?.vatRate,
            sellingPrice: findProductBySku?.priceAfterVat,
            quantity: i.quantity,
            actualPrice: sellingPrice,
            ...(i.discountRate && { discountRate: i.discountRate }),
            ...(i.discountAmount && { discountAmount: i.discountAmount }),
          };
        });

        if (errorMessages?.order?.length > 0 || Object.values(errorMessages?.orderItems).some((errors) => errors.length > 0)) {
          const errorRows = order.items.map((i) => ({
            productSku: i.productSku,
            productName: i?.productName ?? productPricesBySkus.find((p) => p.sku === i.productSku)?.productName,
            supplierId: `${order.supplierId} - ${suppliers.find((s) => s.id === order.supplierId)?.name}`,
            quantity: i.quantity,
            sellingPrice: i.sellingPrice,
            errorMessage: (errorMessages?.order?.join(', ') || '') + (errorMessages?.orderItems[i.index]?.join(', ') || ''),
          }));

          errorData.push(...errorRows);
        } else {
          // Create order
          const createdOrder = await this.createWithoutValidate(creatorUser, {
            name: order.name,
            supplierId: order.supplierId,
            warehouseId: order.warehouseId,
            code: formattedCode,
            items: customItems,
          });

          successData.push({
            id: createdOrder.id,
            code: createdOrder.code,
            supplierId: createdOrder.supplierId,
            supplierName: suppliers.find((s) => s.id === createdOrder.supplierId)?.name,
            totalProducts: createdOrder.items.length,
            totalAmount: createdOrder.totalAmount,
          });
        }
      } catch (error) {
        const errorRows = order.items.map((i) => ({
          productSku: i.productSku,
          productName: i?.productName ?? productPricesBySkus.find((p) => p.sku === i.productSku)?.productName,
          supplierId: `${order.supplierId} - ${suppliers.find((s) => s.id === order.supplierId)?.name}`,
          quantity: i.quantity,
          sellingPrice: i.sellingPrice,
          errorMessage: 'Import order failed',
        }));
        errorData.push(...errorRows);
      }
    }

    return { successData, errorData };
  }

  async createWithoutValidate(creatorUser: GetUserDto, data: CreateOrderDto) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;
    const {
      items, supplierId, warehouseId, ...rest
    } = data;

    const listItems = items.map((item, index) => ({
      ...item,
      itemLineId: index + 1,
    }));

    return this.orderRepository.createAndReturnItems({
      ...rest,
      code: data.code,
      status: PurchasingOrderStatus.DRAFT,
      orderType: PurchasingOrderType.PO,
      totalAmount: items.reduce((acc, item) => acc + (item.actualPrice * (100 - (item.discountRate || 0)) / 100 - (item.discountAmount || 0)) * item.quantity, 0),
      warehouseId,
      supplierId,
      creatorId,
      creatorName,
      platformId,
    }, listItems);
  }

  protected async validateReturnedQuantities(
    platformId: number,
    referenceCode: string,
    orderItems: CreateOrderItemParams[],
    originalOrderItems: PurchasingServiceOrderItem[],
    oldItems?: PurchasingServiceOrderItem[],
  ) {
    const getImportRequestRequest = new GetImportRequestByReferenceCodeRequest({
      platformId,
      referenceCode,
    });

    const getImportRequest = this.warehouseGrpcClient.getImportRequestByReferenceCode(getImportRequestRequest);

    const getImportRequestResponse = new GetImportRequestByReferenceCodeResponse(await firstValueFrom(getImportRequest));

    const importRequestItems = getImportRequestResponse?.importRequest?.items ?? [];

    orderItems.forEach((orderItem) => {
      if (!orderItem.itemLineId) {
        throw new BaseException(Errors.ORDER.ORDER_ITEM_LINE_ID_REQUIRED);
      }
      const findImportRequestItem = importRequestItems.find((item) => item.lineItemId === orderItem.itemLineId);
      const originalOrderItem = originalOrderItems.find((item) => item.itemLineId === orderItem.itemLineId);
      const existedOrderReturnItem = oldItems?.find((item) => item.itemLineId === orderItem.itemLineId);

      if ((orderItem.quantity > (originalOrderItem.quantity - originalOrderItem.returnedQuantity + (existedOrderReturnItem?.quantity ?? 0))
        || orderItem.quantity > (findImportRequestItem?.importedQuantity ?? 0))) {
        throw new BaseException(Errors.PURCHASING.ORDER.ORDER_ITEM_RETURNED_QUANTITY_INVALID);
      }
    });
  }

  protected async updateReturnedQuantityInOrderItemsInPOWhenCreatePOR(
    originalOrderId: number,
    orderItems: CreateOrderItemParams[],
    originalOrderItems: PurchasingServiceOrderItem[],
    oldItems?: PurchasingServiceOrderItem[],
  ) {
    const updatedOrderItems = originalOrderItems.map((item) => ({
      ...item,
      returnedQuantity: item.returnedQuantity - (oldItems?.find((i) => i.itemLineId === item.itemLineId)?.quantity ?? 0) + (orderItems.find((i) => i.itemLineId === item.itemLineId)?.quantity ?? 0),
    }));

    await this.orderRepository.updateOrderItems(originalOrderId, updatedOrderItems);
  }

  protected async updateReturnedQuantityInOrderItemsInPOR(
    orderId: number,
    orderItems: CreateOrderItemParams[],
  ) {
    await this.orderRepository.updateOrderItems(orderId, orderItems);
  }

  protected async getOriginalOrder(platformId: number, referenceCode: string) {
    if (!referenceCode) {
      throw new BaseException(Errors.ORDER.REFERENCE_CODE_REQUIRED);
    }

    const findOriginalOrderByCode = await this.orderRepository.findByCode(platformId, referenceCode, {
      items: true,
    });

    return findOriginalOrderByCode;
  }

  async cancelOrder(platformId: number, id: number) {
    const order = await this.orderRepository.findById(platformId, id);

    if (!order) {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_NOT_FOUND);
    }

    switch (order.status) {
      case PurchasingOrderStatus.DRAFT:
        break;
      case PurchasingOrderStatus.SENT: {
        const cancelImportRequest = new CancelImportRequestRequest({
          platformId,
          referenceCode: order.code,
        });
        await firstValueFrom(this.warehouseGrpcClient.cancelImportRequest(cancelImportRequest));

        break;
      }
      case PurchasingOrderStatus.WAITING_FOR_EXPORT: {
        const cancelExportRequest = new CancelExportRequestRequest({
          platformId,
          referenceCode: order.code,
        });
        await firstValueFrom(this.warehouseGrpcClient.cancelExportRequest(cancelExportRequest));

        break;
      }
      default:
        throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_NOT_ALLOW_CANCEL);
    }
    const result = await this.orderRepository.updateOrderStatus(platformId, id, PurchasingOrderStatus.CANCELED);

    if (order.orderType === PurchasingOrderType.POR) {
      await this.handlePORWhenCancel(platformId, order.status, {
        referenceCode: order.referenceCode,
        items: order.items,
      });
    }
    return result;
  }

  async handlePORWhenCancel(platformId: number, status: PurchasingOrderStatus, order: {
    referenceCode: string;
    items: {
      itemLineId: number;
      quantity: number;
    }[];
  }) {
    const originalOrder = await this.getOriginalOrder(platformId, order.referenceCode);

    const originalOrderItems = originalOrder?.items.map((item) => ({
      ...item,
      returnedQuantity: item.returnedQuantity - (order.items.find((i) => i.itemLineId === item.itemLineId)?.quantity ?? 0),
    }));

    await this.orderRepository.updateOrderItems(originalOrder.id, originalOrderItems);
    await this.updateReturnedQuantity(platformId, originalOrder.code, status === PurchasingOrderStatus.WAITING_FOR_EXPORT ? new Date() : undefined);
  }
}
