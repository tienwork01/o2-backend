import {
  forwardRef, Inject, Injectable, OnModuleInit,
} from '@nestjs/common';

import { DEFAULT_E_INVOICE_DELAY, Errors, ProductTypeNames } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { OrderQueueJobsService } from '@n-modules/order-service/queue-jobs/order-queue-jobs.service';
import {
  CreatePrescriptionItemsRequest,
  CreateServiceWalletsRequest, CreateServiceWalletsResponse,
  DeletePrescriptionAdditionalItemsRequest,
  DeleteServiceWalletsRequest,
  GetListServiceWalletForRollbackGrpcRequest,
  GetListServiceWalletForRollbackGrpcResponse,
  GetPrescriptionByCodeRequest, GetPrescriptionByCodeResponse,
  RollbackQuantitiesInServiceWalletsGrpcRequest,
  UpdateActualPurchaseQuantityInPrescriptionRequest,
  UpdateQuantitiesInServiceWalletsGrpcRequest,
  UpdateVisitCashierRequest,
} from '@n-protos/gen/src/protos/clinic-services_pb';
import {
  CreateLoyaltyPointTransactionRequest, CreateLoyaltyPointTransactionResponse, DeleteLoyaltyPointTransactionRequest, FindCustomerByIdRequest, FindCustomerByIdResponse, UpdateCustomerPointRequest,
} from '@n-protos/gen/src/protos/customer-services_pb';
import {
  GetCalculatedLoyaltyPointsRequest, GetCalculatedLoyaltyPointsResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import { CreateAmbassadorVoucherUsageRequest, DeleteAmbassadorVoucherUsageRequest, FindVoucherByIdRequest, FindVoucherByIdResponse, UpdateSpentAmountInPromotionsRequest, UpdateVoucherExpirationRequest, UpdateVoucherStatusRequest } from '@n-protos/gen/src/protos/promotion-services_pb';
import { UpdateCashierOrConsultorRequest, UpdateCashierOrConsultorResponse } from '@n-protos/gen/src/protos/report-services_pb';
import {
  CreateExportRequestRequest,
  CreateExportRequestResponse,
  CreateExportTransactionRequest,
  CreateExportTransactionResponse,
  CreateImportRequestRequest,
  CreateImportRequestResponse,
  CreateImportTransactionRequest,
  CreateImportTransactionResponse,
  DeleteExportRequestRequest,
  DeleteExportTransactionRequest,
  DeleteImportRequestRequest,
  DeleteImportTransactionRequest,
} from '@n-protos/gen/src/protos/warehouse-services_pb';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { ConfigService } from '@nestjs/config';
import { ClientGrpc } from '@nestjs/microservices';
import {
  CustomerLoyaltyPointTransactionType, OrderStatus, OrderType, PromotionType,
} from '@prisma/client';
import moment from 'moment-timezone';
import { firstValueFrom, lastValueFrom } from 'rxjs';
import { logger } from '@n-utils';
import { CategoryRepository } from '../../categories/categories.repository';
import {
  ChangePaymentMethodAndCashierDto,
  UpdateCashierParams,
  UpdateOrderPaymentDto,
} from '../dtos';
import { OrderRepository } from '../orders.repository';
// eslint-disable-next-line import/no-cycle
import { CreateOrderService } from './create-order.service';

interface IRollbackItems {
  orderId?: number;
  serviceWalletIds?: number[];
  updatedSingleServiceWallets?: { id: number; availableQuantity: number }[];
  updatedComboServiceWallets?: { id: number; availableQuantity: number }[];
  updatedOrder?: boolean;
  exportRequestId?: number;
  exportTransactionId?: number;
  importRequestId?: number;
  importTransactionId?: number;
  loyaltyPointTransactionId?: number;
  customerLoyaltyPoints?: {
    platformId: number,
    customerId: number,
    body: {
      rollbackAccumulatedPointDelta: number,
      rollbackLoyaltyPointDelta: number,
    }
  };
  customerLoyaltyPointsWithLoyaltyPointPayment?: {
    platformId: number,
    customerId: number,
    body: {
      rollbackLoyaltyPointDelta: number,
    }
  };
  consumptionLoyaltyPointTransactionId?: number;
  updatedPrescription?: {
    platformId: number,
    prescriptionCode: string,
    body: {
      productId: number,
      actualPurchaseQuantity: number,
    }[],
    operation: 'increment' | 'decrement'
  };
  createdPrescriptionItems?: {
    prescriptionId: number,
  };
  updatedPromotions?: {
    promotionId: number,
    spentAmount: number,
  }[];
  createdAmbassadorVoucherUsage?: {
    platformId: number,
    voucherId: number,
    customerId: number,
  };
  ambassadorVoucherOwnerLoyaltyPoints?: {
    platformId: number,
    customerId: number,
    body: {
      rollbackAccumulatedPointDelta: number,
      rollbackLoyaltyPointDelta: number,
    }
  };
  ambassadorVoucherOwnerLoyaltyPointTransactionId?: number;

}

interface IRollbackUpdatePaymentMethod {
  customerLoyaltyPoints?: {
    platformId: number,
    customerId: number,
    body: {
      rollbackAccumulatedPointDelta: number,
      rollbackLoyaltyPointDelta: number,
    }
  };
  oldLoyaltyPointTransactionId?: number;
  newLoyaltyPointTransactionId?: number;
}

type OrderServiceItem = {
  productId: number;
  originalPrice: number;
  sellingPrice: number;
  priceAfterDiscount: number;
  vatRate: number;
  discountRate: number;
  discountAmount: number;
  quantity: number;
};

@Injectable()
export class UpdateOrderPaymentService implements OnModuleInit {
  private warehouseGrpcClient;

  private productGrpcClient;

  private customerGrpcClient;

  private clinicGrpcClient;

  private promotionGrpcClient;

  private reportGrpcClient;

  private orderToInvoiceDelay: number;

  private readonly serviceWalletLogger = logger({
    infoFile: 'service-wallet-info.log',
    errorFile: 'service-wallet-error.log',
  });

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly categoriesRepository: CategoryRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly orderQueueJobsService: OrderQueueJobsService,
    @Inject(forwardRef(() => CreateOrderService)) private readonly createOrderService: CreateOrderService,
    @Inject('WAREHOUSE_GRPC_SERVICE') private readonly warehouseGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('PROMOTION_GRPC_SERVICE') private readonly promotionGrpc: ClientGrpc,
    @Inject('REPORT_GRPC_SERVICE') protected readonly reportGrpc: ClientGrpc,
    private readonly configService: ConfigService,
  ) { }

  onModuleInit() {
    this.warehouseGrpcClient = this.warehouseGrpc.getService('WarehouseServices');
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
    this.clinicGrpcClient = this.clinicGrpc.getService('ClinicServices');
    this.promotionGrpcClient = this.promotionGrpc.getService('PromotionServices');
    this.reportGrpcClient = this.reportGrpc.getService('ReportServices');
    this.orderToInvoiceDelay = Number(this.configService.get('app.orderToInvoiceDelay')) || DEFAULT_E_INVOICE_DELAY;
  }

  async changePaymentMethodInOrderPayment(creatorUser: GetUserDto, orderId: number, data: ChangePaymentMethodAndCashierDto) {
    const { order: existedOrder } = await this.orderRepository.findById(creatorUser.platformId, orderId, false, false, false, true);

    if (!existedOrder) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    const { orderPayments, cashierId, cashierName } = data;

    const newOrrder = await this.orderRepository.updateCashier(creatorUser.platformId, orderId, {
      cashierId,
      cashierName,
    });

    await this.validateDuplicatePaymentMethod(orderPayments.map((item) => item.paymentMethodId));
    await this.validatePaymentMethodExistence(creatorUser.platformId, orderPayments.map((item) => item.paymentMethodId));
    await this.checkTotalPaymentAmountEqualToOrderAmount(Number(existedOrder.totalAmount), orderPayments.map((item) => item.amount));

    // check if order is new
    if (existedOrder.status === OrderStatus.NEW && existedOrder.orderPayments.length === 0) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_PAID);
    }

    // Check loyalty point payment method not change
    const loyaltyPointPaymentMethod = await this.categoriesRepository.getLoyaltyPointPaymentMethod(creatorUser.platformId);
    const oldLoyaltyPoint = existedOrder.orderPayments.find((item) => item.paymentMethodId === loyaltyPointPaymentMethod?.id);
    const newLoyaltyPoint = orderPayments.find((item) => item.paymentMethodId === loyaltyPointPaymentMethod?.id);

    const loyaltyPointTransactions: {
      accumulatedPointDelta: number;
      loyaltyPointDelta: number;
      type: CustomerLoyaltyPointTransactionType;
    }[] = [];

    const oldLoyaltyPointAmount = Number(oldLoyaltyPoint?.amount) || 0;
    const newLoyaltyPointAmount = Number(newLoyaltyPoint?.amount) || 0;

    // If there's an old loyalty point and either no new point or the amount has changed
    if (oldLoyaltyPointAmount > 0 && oldLoyaltyPointAmount !== newLoyaltyPointAmount) {
      loyaltyPointTransactions.push({
        accumulatedPointDelta: oldLoyaltyPointAmount,
        loyaltyPointDelta: oldLoyaltyPointAmount,
        type: CustomerLoyaltyPointTransactionType.refund_earning,
      });
    }

    // If there's a new loyalty point and either no old point or the amount has changed
    if (newLoyaltyPointAmount > 0 && oldLoyaltyPointAmount !== newLoyaltyPointAmount) {
      loyaltyPointTransactions.push({
        accumulatedPointDelta: -newLoyaltyPointAmount,
        loyaltyPointDelta: -newLoyaltyPointAmount,
        type: CustomerLoyaltyPointTransactionType.earning,
      });
    }

    const calculatedLoyaltyPoints = loyaltyPointTransactions.reduce((acc, item) => acc + item.loyaltyPointDelta, 0);
    const calculatedAccumulatedPoints = loyaltyPointTransactions.reduce((acc, item) => acc + item.accumulatedPointDelta, 0);

    const rollbackItems: IRollbackUpdatePaymentMethod = {};

    // ---------------------------------------------------------- Update customer loyalty points --------------------------------------------------
    const updateCustomerPointRequest = new UpdateCustomerPointRequest({
      platformId: creatorUser.platformId,
      customerId: existedOrder.customerId,
      body: {
        accumulatedPointDelta: calculatedAccumulatedPoints,
        loyaltyPointDelta: calculatedLoyaltyPoints,
      },
    });

    const updateCustomerPoint = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateCustomerPointRequest);

    try {
      await firstValueFrom(updateCustomerPoint);
      rollbackItems.customerLoyaltyPoints = {
        platformId: creatorUser.platformId,
        customerId: existedOrder.customerId,
        body: {
          rollbackAccumulatedPointDelta: -calculatedAccumulatedPoints,
          rollbackLoyaltyPointDelta: -calculatedLoyaltyPoints,
        },
      };
    } catch (error) {
      this.rollbackUpdatePaymentMethod(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
    }

    // ---------------------------------------------------------- Update customer loyalty points with loyalty point payment --------------------------------------------------
    if (loyaltyPointTransactions.length > 0) {
      if (loyaltyPointTransactions[0]) {
        try {
          const one = await this.createLoyaltyPointTransaction(creatorUser.platformId, existedOrder, {
            type: loyaltyPointTransactions[0].type,
            accumulatedPoint: loyaltyPointTransactions[0].accumulatedPointDelta,
            loyaltyPoint: loyaltyPointTransactions[0].loyaltyPointDelta,
          });
          rollbackItems.newLoyaltyPointTransactionId = one.createdLoyaltyPointTransactionId;
        } catch (error) {
          this.rollbackUpdatePaymentMethod(creatorUser.platformId, rollbackItems);
          throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.CREATE_LOYALTY_POINT_TRANSACTION_FAILED);
        }
      }

      if (loyaltyPointTransactions[1]) {
        try {
          const two = await this.createLoyaltyPointTransaction(creatorUser.platformId, existedOrder, {
            type: loyaltyPointTransactions[1].type,
            accumulatedPoint: loyaltyPointTransactions[1].accumulatedPointDelta,
            loyaltyPoint: loyaltyPointTransactions[1].loyaltyPointDelta,
          });
          rollbackItems.oldLoyaltyPointTransactionId = two.createdLoyaltyPointTransactionId;
        } catch (error) {
          this.rollbackUpdatePaymentMethod(creatorUser.platformId, rollbackItems);
          throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.CREATE_LOYALTY_POINT_TRANSACTION_FAILED);
        }
      }
    }

    const result = await this.txHost.withTransaction(async () => {
      await this.orderRepository.deleteOrderPayments(creatorUser.platformId, orderId);

      const createdData = await this.orderRepository.createOrderPayments(creatorUser.platformId, orderId, orderPayments.map((item) => ({
        ...item,
        platformId: creatorUser.platformId,
        createdAt: new Date(existedOrder?.orderPayments[0]?.createdAt),
      })));

      return createdData;
    });

    if (existedOrder.cashierId !== cashierId) {
      await Promise.all([
        this.updateCashierOrConsultorReport(creatorUser.platformId, newOrrder.code),
        this.updateCashierForVisit(creatorUser.platformId, existedOrder.visitId, {
          cashierStaffId: cashierId,
          cashierStaffName: cashierName,
        }),
      ]);
    }

    return result;
  }

  async updateOrderPayment(id: number, creatorUser: GetUserDto, data: UpdateOrderPaymentDto) {
    let result;
    const { platformId } = creatorUser;
    const { order: existedOrder } = await this.orderRepository.findById(platformId, id, true, true, true, true);

    if (!existedOrder) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    if (existedOrder.orderPayments.length > 0) {
      throw new BaseException(Errors.ORDER.ORDER_ALREADY_PAID);
    }

    await this.validateDuplicatePaymentMethod(data.orderPayments.map((item) => item.paymentMethodId));

    await this.updatePreviousLoyaltyPoint(platformId, id, existedOrder.customerId);

    switch (existedOrder.orderType) {
      case OrderType.SO: {
        result = await this.updateSellingOrderPayment(id, creatorUser, data, existedOrder);
        break;
      }
      case OrderType.SOR: {
        result = await this.updateSellingOrderReturnPayment(id, creatorUser, data, existedOrder);
        break;
      }
      default:
        throw new BaseException(Errors.ORDER.ORDER_TYPE_NOT_FOUND);
    }

    if (data.cashierId !== existedOrder.cashierId) {
      await Promise.all([
        this.updateCashierOrConsultorReport(platformId, result.code),
        this.updateCashierForVisit(platformId, existedOrder.visitId, {
          cashierStaffId: data.cashierId,
          cashierStaffName: data.cashierName,
        }),
      ]);
    }

    if (existedOrder.orderPromotions?.length > 0) {
      const vouchersConvertedFromLoyaltyPoints = existedOrder.orderPromotions.filter((promotion) => promotion.promotionType === PromotionType.CONVERTED_FROM_LOYALTY_POINTS)
        .map((promotion) => promotion.voucherId);

      await firstValueFrom(this.promotionGrpcClient.updateVoucherExpiration(new UpdateVoucherExpirationRequest({
        platformId,
        voucherIds: vouchersConvertedFromLoyaltyPoints,
        date: new Date().toISOString(),
      })));
    }

    return result;
  }

  private async updateSellingOrderPayment(id: number, creatorUser: GetUserDto, paymentUpdateData: UpdateOrderPaymentDto, existedOrder: any) {
    await this.validatePaymentMethodExistence(creatorUser.platformId, paymentUpdateData.orderPayments.map((item) => item.paymentMethodId));
    await this.validateTotalAmountInPayment(existedOrder.totalAmount, paymentUpdateData);

    const requestType = await this.categoriesRepository.getDefaultExportType(creatorUser.platformId);

    const calculatedLoyaltyPoints = await this.getCalculatedLoyaltyPoints(creatorUser.platformId, existedOrder.orderItems, existedOrder.customerTierId);

    const loyaltyPointPaymentMethod = await this.categoriesRepository.getLoyaltyPointPaymentMethod(creatorUser.platformId);

    const existedLoyaltyPointPaymentMethodInPaymentMethod = paymentUpdateData.orderPayments.find((item) => item.paymentMethodId === loyaltyPointPaymentMethod?.id);

    if (existedLoyaltyPointPaymentMethodInPaymentMethod) {
      await this.checkCustomerLoyaltyPoints(creatorUser.platformId, existedOrder.customerId, existedLoyaltyPointPaymentMethodInPaymentMethod.amount);
    }

    const listOrderPayments = paymentUpdateData.orderPayments.map((item) => ({
      ...item,
      platformId: existedOrder.platformId,
    }));

    const listOrderBarcodes = await this.orderRepository.getOrderBarcodesByOrderId(creatorUser.platformId, id);

    const isPaymentWithTwoStepInStock = listOrderBarcodes.length > 0 && listOrderBarcodes[0].id !== null;

    if (isPaymentWithTwoStepInStock) {
      // Check if barcode valid in warehouse and stock zone
    }

    const {
      orderItemsWithServiceProducts,
      orderItemsWithServiceProductCombos,
      orderItemsWithPhysicalProducts,
    } = await this.GroupOrderItemsByProductType(existedOrder);

    let updatedStatusOrder;

    if (!isPaymentWithTwoStepInStock && this.checkValidRequestQuantity(orderItemsWithPhysicalProducts)) updatedStatusOrder = OrderStatus.PAID;
    else updatedStatusOrder = OrderStatus.EXPORTED;

    const promotionWithAmount: {
      promotionId: number,
      spentAmount: number
    }[] = [];

    const itemPromotions = existedOrder.orderPromotions.filter((item) => !item.amount);
    const orderPromotions = existedOrder.orderPromotions.filter((item) => item.amount);

    if (itemPromotions.length > 0) {
      existedOrder.orderItems.map((item) => item?.voucherInfo?.map((info: {
        id: number,
        name: string,
        amount: number
      }) => {
        if (promotionWithAmount.find((promotion) => promotion.promotionId === info.id)) {
          promotionWithAmount.find((promotion) => promotion.promotionId === info.id).spentAmount += info.amount * item.quantity;
        } else {
          promotionWithAmount.push({
            promotionId: info.id,
            spentAmount: info.amount * item.quantity,
          });
        }
        return null;
      }));
    }

    if (orderPromotions.length > 0) {
      orderPromotions.forEach((item) => {
        promotionWithAmount.push({
          promotionId: item.promotionId,
          spentAmount: item.amount,
        });
      });
    }

    const prescriptionCode = existedOrder.referenceCode;

    // Begin Distributed Transaction
    const rollbackItems: IRollbackItems = {};

    // Update order payment and order status
    let order;
    try {
      order = await this.orderRepository.updateOrderPayment(creatorUser.platformId, id, paymentUpdateData.cashierId ? {
        id: paymentUpdateData.cashierId,
        name: paymentUpdateData.cashierName,
      } : {
        id: creatorUser.id,
        name: creatorUser.name,
      }, updatedStatusOrder, listOrderPayments);
      rollbackItems.orderId = order.id;
    } catch {
      this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.ORDER.UPDATE_ORDER_PAYMENT_FAILED);
    }

    // ---------------------------------------------------------- Create service wallets --------------------------------------------------
    const customerInfo = {
      customerId: existedOrder.customerId,
      customerName: existedOrder.customerName,
      customerPhone: existedOrder.customerPhone,
    };

    const listServiceWallets: {
      customerId: number,
      customerName: string,
      customerPhone: string,
      comboId?: number,
      comboName?: string,
      productId: number,
      productName: string,
      availableQuantity: number,
      orderId: number,
      doctorNotes?: string,
      adviceNurse?: string,
    }[] = [];

    // Handle product combo service to create service wallets
    if (orderItemsWithServiceProductCombos.length > 0) {
      const productCombosServiceWallets = orderItemsWithServiceProductCombos.flatMap(item =>
        item.components?.map(component => {
          if (!component.options || component.options.length === 0) return null; // bỏ component không có options
          // Nếu selectedIndex không tồn tại hoặc <0 thì lấy 0
          const selectedIndex = (typeof component.selectedIndex === 'number' && component.selectedIndex >= 0)
            ? component.selectedIndex
            : 0;
          const selectedOption = component.options[selectedIndex] || component.options[0]; // đảm bảo luôn có option
          return {
            ...customerInfo,
            comboId: item.productId,
            comboName: item.productName,
            productId: selectedOption.productId,
            productName: selectedOption.productName,
            availableQuantity: selectedOption.quantity * item.quantity,
            doctorNotes: item.doctorNotes,
            adviceNurse: item.adviceNurse,
            orderId: existedOrder.id,
          };
        }).filter(Boolean) || []
      );

      listServiceWallets.push(...productCombosServiceWallets);
    }

    // Handle product service to create service wallets
    if (orderItemsWithServiceProducts.length > 0) {
      const productServiceWallets = orderItemsWithServiceProducts.map((item) => ({
        ...customerInfo,
        // comboId: null,
        // comboName: null,
        productId: item.productId,
        productName: item.productName,
        availableQuantity: item.quantity,
        doctorNotes: item.doctorNotes,
        adviceNurse: item.adviceNurse,
        orderId: existedOrder.id,
      }));

      listServiceWallets.push(...productServiceWallets);
    }

    // TODO: get notes from prescription

    if (listServiceWallets.length > 0) {
      try {
        // Log thông tin order và listServiceWallets trước khi tạo
        this.serviceWalletLogger.info('Creating service wallets from order', {
          orderId: existedOrder.id,
          orderCode: existedOrder.code,
          platformId: creatorUser.platformId,
          prescriptionCode,
          listServiceWallets,
        });

        const createServiceWalletsBody = new CreateServiceWalletsRequest({
          platformId: creatorUser.platformId,
          prescriptionCode,
          body: listServiceWallets,
        });

        const createdServiceWallets = this.clinicGrpcClient.createServiceWallets(createServiceWalletsBody);

        const result = new CreateServiceWalletsResponse(await lastValueFrom(createdServiceWallets));

        rollbackItems.serviceWalletIds = result.createdServiceWalletIds;

        // Log sau khi tạo thành công
        this.serviceWalletLogger.info('Service wallets created successfully', {
          orderId: existedOrder.id,
          orderCode: existedOrder.code,
          platformId: creatorUser.platformId,
          createdServiceWalletIds: result.createdServiceWalletIds,
        });

        // Enqueue job để check sau 5 phút
        // const checkTime = new Date(Date.now() + 5 * 60 * 1000); // 5 phút sau
        // await this.orderQueueJobsService.enqueue(
        //   creatorUser.platformId,
        //   'checkAndCreateServiceWallets',
        //   existedOrder.id,
        //   checkTime.toISOString(),
        //   {
        //     orderId: existedOrder.id,
        //     orderCode: existedOrder.code,
        //     prescriptionCode,
        //     listServiceWallets,
        //   },
        // );

        // this.serviceWalletLogger.info('Enqueued job to check service wallets after 5 minutes', {
        //   orderId: existedOrder.id,
        //   orderCode: existedOrder.code,
        //   checkTime: checkTime.toISOString(),
        // });
      } catch (error) {
        this.serviceWalletLogger.error('Failed to create service wallets', {
          orderId: existedOrder.id,
          orderCode: existedOrder.code,
          platformId: creatorUser.platformId,
          error: error.message,
          stack: error.stack,
        });
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.CLINIC.CREATE_SERVICE_WALLETS_FAILED);
      }
    }

    // ---------------------------------------------------------- Create export request and transaction --------------------------------------------------
    if (orderItemsWithPhysicalProducts.length > 0
      && this.checkValidRequestQuantity(orderItemsWithPhysicalProducts)
    ) {
      const validOrderItems = orderItemsWithPhysicalProducts.filter((item) => item.quantity > 0);
      // Create export request
      const exportRequestBody = new CreateExportRequestRequest({
        creatorUser,
        body: {
          referenceCode: existedOrder.code,
          typeId: requestType.id,
          warehouseId: existedOrder.warehouseId,
          note: 'Auto create export request from order',
          items: validOrderItems.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            uomId: item.uomId,
            uomName: item.uomName,
            lineItemId: item.itemLineId,
            requestedQuantity: item.quantity,
          })),
        },
      });

      const exportRequest = this.warehouseGrpcClient.createExportRequest(exportRequestBody);

      try {
        const result = new CreateExportRequestResponse(await firstValueFrom(exportRequest));

        rollbackItems.exportRequestId = result.createdExportRequestId;
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);

        throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_CREATE_FAILED);
      }

      const validBarcodes = listOrderBarcodes.filter((barcode) => validOrderItems.some(({ productId }) => productId === barcode.productId));
      if (isPaymentWithTwoStepInStock && validBarcodes.length > 0) {
        // Create export transaction
        const exportTransactionBody = new CreateExportTransactionRequest({
          creatorUser,
          body: {
            requestId: rollbackItems.exportRequestId,
            stockZoneId: existedOrder.stockZoneId,
            transactionItems: validBarcodes.map((item) => ({
              itemLineId: item.itemLineId,
              barcodeId: item.barcodeId,
              quantity: item.quantity,
            })),
          },
        });

        const exportTransaction = this.warehouseGrpcClient.createExportTransaction(exportTransactionBody);

        try {
          const result = new CreateExportTransactionResponse(await firstValueFrom(exportTransaction));
          rollbackItems.exportTransactionId = result.createdExportTransactionId;
        } catch (error) {
          this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
          throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_CREATE_FAILED);
        }
      }
    }

    // ---------------------------------------------------------- Create loyalty point transaction --------------------------------------------------
    try {
      const result = await this.createLoyaltyPointTransaction(creatorUser.platformId, existedOrder, {
        type: 'earning',
        accumulatedPoint: Number(existedOrder.totalAmount),
        loyaltyPoint: calculatedLoyaltyPoints,
      });
      rollbackItems.loyaltyPointTransactionId = result.createdLoyaltyPointTransactionId;
    } catch {
      this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.CREATE_LOYALTY_POINT_TRANSACTION_FAILED);
    }

    // ---------------------------------------------------------- Update customer loyalty points --------------------------------------------------
    const updateCustomerPointRequest = new UpdateCustomerPointRequest({
      platformId: creatorUser.platformId,
      customerId: existedOrder.customerId,
      body: {
        accumulatedPointDelta: Number(existedOrder.totalAmount),
        loyaltyPointDelta: calculatedLoyaltyPoints,
      },
    });

    const updateCustomerPoint = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateCustomerPointRequest);

    try {
      await firstValueFrom(updateCustomerPoint);
      rollbackItems.customerLoyaltyPoints = {
        platformId: creatorUser.platformId,
        customerId: existedOrder.customerId,
        body: {
          rollbackAccumulatedPointDelta: existedOrder.orderType === OrderType.SO ? (-1) * Number(existedOrder.totalAmount) : Number(existedOrder.totalAmount),
          rollbackLoyaltyPointDelta: existedOrder.orderType === OrderType.SO ? (-1) * calculatedLoyaltyPoints : calculatedLoyaltyPoints,
        },
      };
    } catch (error) {
      this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
    }

    // ---------------------------------------------------------- Update Prescription if existed --------------------------------------------------

    try {
      if (prescriptionCode) {
        const getPrescriptionByCodeBody = new GetPrescriptionByCodeRequest({
          platformId: creatorUser.platformId,
          prescriptionCode,
        });

        const request = this.clinicGrpcClient.getPrescriptionByCode(getPrescriptionByCodeBody);

        const getPrescriptionByCodeResult = new GetPrescriptionByCodeResponse(await lastValueFrom(request));

        const listProducts = [];

        existedOrder.orderItems.forEach((item) => {
          const index = listProducts.findIndex((product) => product.productId === item.productId);
          if (index !== -1) {
            listProducts[index].quantity += item.quantity;
          } else {
            listProducts.push(item);
          }
        });

        const updateItems = getPrescriptionByCodeResult?.prescription?.items?.map((item) => {
          const quantity = listProducts.find((product) => product.productId === item.productId)?.quantity || 0;

          return {
            productId: item.productId,
            actualPurchaseQuantity: quantity,
          };
        });

        const createItems = [];

        listProducts.forEach((product) => {
          const index = updateItems.findIndex((item) => item.productId === product.productId);
          if (index === -1) {
            createItems.push({
              productId: product.productId,
              productName: product.productName,
              sku: product.sku,
              uomId: product.uomId,
              uomName: product.uomName,
              sellingPrice: product.sellingPrice,
              originalPrice: product.originalPrice,
              quantity: product.quantity,
              morningDosage: product.morningDosage,
              noonDosage: product.noonDosage,
              afternoonDosage: product.afternoonDosage,
              eveningDosage: product.eveningDosage,
              usageInstructions: product.usageInstructions,
              doctorNotes: product.doctorNotes,
              adviceNurse: product.adviceNurse,
              actualPurchaseQuantity: product.quantity,
              isAdditionalItemFromOrder: true,
              components: product.components,
            });
          }
        });

        if (updateItems?.length > 0) {
          await this.updateActualPurchaseQuantityInPrescription(
            {
              platformId: creatorUser.platformId,
              prescriptionCode: existedOrder.referenceCode,
              body: updateItems,
              operation: 'increment',
            },
            rollbackItems,
          );
        }

        if (createItems?.length > 0) {
          const createItemsWithComboComponents = createItems.map((item) => ({
            ...item,
            components: item.components,
          }));

          await this.createPrescriptionItems(
            {
              platformId: creatorUser.platformId,
              prescriptionId: getPrescriptionByCodeResult.prescription.id,
              body: createItemsWithComboComponents,
            },
            rollbackItems,
          );
        }
      }
    } catch (e) {
      this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.UPDATE_ACTUAL_PURCHASE_QUANTITY_FAILED);
    }

    // ---------------------------------------------------------- Update customer loyalty points with loyalty point payment --------------------------------------------------
    if (existedLoyaltyPointPaymentMethodInPaymentMethod) {
      // update customer loyalty point when use loyalty point to pay order
      const updateCustomerPointWithLoyaltyPointPaymentRequest = new UpdateCustomerPointRequest({
        platformId: creatorUser.platformId,
        customerId: existedOrder.customerId,
        body: {
          accumulatedPointDelta: 0,
          loyaltyPointDelta: (-1) * existedLoyaltyPointPaymentMethodInPaymentMethod.amount,
        },
      });

      const updateCustomerPointWithLoyaltyPointPayment = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateCustomerPointWithLoyaltyPointPaymentRequest);

      try {
        await firstValueFrom(updateCustomerPointWithLoyaltyPointPayment);

        rollbackItems.customerLoyaltyPointsWithLoyaltyPointPayment = {
          platformId: creatorUser.platformId,
          customerId: existedOrder.customerId,
          body: {
            rollbackLoyaltyPointDelta: existedLoyaltyPointPaymentMethodInPaymentMethod.amount,
          },
        };
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
      }

      // Create consumption loyalty point transaction
      try {
        const result = await this.createLoyaltyPointTransaction(creatorUser.platformId, existedOrder, {
          type: 'consumption',
          accumulatedPoint: 0,
          loyaltyPoint: (-1) * existedLoyaltyPointPaymentMethodInPaymentMethod.amount,
        });
        rollbackItems.consumptionLoyaltyPointTransactionId = result.createdLoyaltyPointTransactionId;
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.CREATE_LOYALTY_POINT_TRANSACTION_FAILED);
      }
    }

    // ---------------------------------------------------------- Update spent amount in promotions --------------------------------------------------
    if (existedOrder?.orderPromotions?.length > 0) {
      try {
        const body = new UpdateSpentAmountInPromotionsRequest({
          creatorUser,
          promotions: promotionWithAmount,
        });

        await firstValueFrom(this.promotionGrpcClient.updateSpentAmountInPromotions(body));

        rollbackItems.updatedPromotions = promotionWithAmount.map((promotion) => ({
          promotionId: promotion.promotionId,
          spentAmount: promotion.spentAmount * (-1),
        }));
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.ORDER.UPDATE_SPENT_AMOUNT_IN_PROMOTIONS_FAILED);
      }
    }

    const ambassadorPromotion = existedOrder.orderPromotions?.find((item) => item.promotionType === PromotionType.AMBASSADOR);

    if (ambassadorPromotion) {
      try {
        const createAmbassadorVoucherUsageRequest = new CreateAmbassadorVoucherUsageRequest({
          platformId: creatorUser.platformId,
          voucherId: ambassadorPromotion.voucherId,
          customerId: existedOrder.customerId,
          customerName: existedOrder.customerName,
          customerPhone: existedOrder.customerPhone,
        });

        await firstValueFrom(this.promotionGrpcClient.createAmbassadorVoucherUsage(createAmbassadorVoucherUsageRequest));

        rollbackItems.createdAmbassadorVoucherUsage = {
          platformId: creatorUser.platformId,
          voucherId: ambassadorPromotion.voucherId,
          customerId: existedOrder.customerId,
        };
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.PROMOTION.CREATE_AMBASSADOR_VOUCHER_USAGE_FAILED);
      }

      let ambassadorOwnerId: number;
      let ambassadorOwnerTierId: number;

      // find the owner of the voucher
      try {
        const findVoucherByIdRequest = new FindVoucherByIdRequest({
          platformId: creatorUser.platformId,
          voucherId: ambassadorPromotion.voucherId,
        });

        const findVoucherByIdResponse = new FindVoucherByIdResponse(await firstValueFrom(this.promotionGrpcClient.findVoucherById(findVoucherByIdRequest)));

        const { voucher } = findVoucherByIdResponse;

        if (voucher.customerId && voucher.customerId !== existedOrder.customerId) {
          const findOwnerRequest = new FindCustomerByIdRequest({
            platformId: creatorUser.platformId,
            customerId: voucher.customerId,
          });

          const findOwnerResponse = new FindCustomerByIdResponse(await firstValueFrom(this.customerGrpcClient.findCustomerById(findOwnerRequest)));

          ambassadorOwnerId = findOwnerResponse.id;
          ambassadorOwnerTierId = findOwnerResponse.tier.id;
        }
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.PROMOTION.FIND_VOUCHER_BY_ID_FAILED);
      }

      // if ambassador voucher has owner
      if (ambassadorOwnerId) {
        // ---------------------------------------------------------- Update the owner loyalty points --------------------------------------------------
        const updateAmbassadorVoucherOwnerLoyaltyPointsRequest = new UpdateCustomerPointRequest({
          platformId: creatorUser.platformId,
          customerId: ambassadorOwnerId,
          body: {
            accumulatedPointDelta: 0,
            loyaltyPointDelta: ambassadorPromotion.amount,
          },
        });

        const updateAmbassadorVoucherOwnerLoyaltyPoints = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateAmbassadorVoucherOwnerLoyaltyPointsRequest);

        try {
          await firstValueFrom(updateAmbassadorVoucherOwnerLoyaltyPoints);
          rollbackItems.ambassadorVoucherOwnerLoyaltyPoints = {
            platformId: creatorUser.platformId,
            customerId: ambassadorOwnerId,
            body: {
              rollbackAccumulatedPointDelta: existedOrder.orderType === OrderType.SO ? (-1) * Number(existedOrder.totalAmount) : Number(existedOrder.totalAmount),
              rollbackLoyaltyPointDelta: existedOrder.orderType === OrderType.SO ? (-1) * calculatedLoyaltyPoints : calculatedLoyaltyPoints,
            },
          };
        } catch (error) {
          this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
          throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
        }

        // Create owner loyalty point transaction
        try {
          const result = await this.createLoyaltyPointTransaction(creatorUser.platformId, {
            ...existedOrder,
            customerId: ambassadorOwnerId,
            customerTierId: ambassadorOwnerTierId,
          }, {
            type: 'earning',
            accumulatedPoint: 0,
            loyaltyPoint: ambassadorPromotion.amount,
          });
          rollbackItems.ambassadorVoucherOwnerLoyaltyPointTransactionId = result.createdLoyaltyPointTransactionId;
        } catch (error) {
          this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
          throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.CREATE_LOYALTY_POINT_TRANSACTION_FAILED);
        }
      }
    }

    // Add to queue for electronic invoice preparation only if order has no physical products with quantity > 0
    // Physical products will be added to queue after export transaction is created
    const hasPhysicalProductsWithQuantity = orderItemsWithPhysicalProducts.some((item) => item.quantity && Number(item.quantity) > 0);
    if (!hasPhysicalProductsWithQuantity) {
      await this.orderQueueJobsService.enqueue(creatorUser.platformId, 'prepareElectronicInvoice', id, (new Date(Date.now() + this.orderToInvoiceDelay * 60 * 1000)).toISOString());
    }

    return order;
  }

  private async updateSellingOrderReturnPayment(id: number, creatorUser: GetUserDto, paymentUpdateData: UpdateOrderPaymentDto, existedOrder: any) {
    await this.validatePaymentMethodExistence(creatorUser.platformId, paymentUpdateData.orderPayments.map((item) => item.paymentMethodId));
    await this.validateTotalAmountInPayment(existedOrder.totalAmount, paymentUpdateData);

    const requestType = await this.categoriesRepository.getDefaultImportType(creatorUser.platformId);

    const calculatedLoyaltyPoints = await this.getCalculatedLoyaltyPoints(creatorUser.platformId, existedOrder.orderItems, existedOrder.customerTierId);

    const loyaltyPointPaymentMethod = await this.categoriesRepository.getLoyaltyPointPaymentMethod(creatorUser.platformId);

    const existedLoyaltyPointPaymentMethodInPaymentMethod = paymentUpdateData.orderPayments.find((item) => item.paymentMethodId === loyaltyPointPaymentMethod?.id);

    // if (existedLoyaltyPointPaymentMethodInPaymentMethod) {
    //   await this.checkCustomerLoyaltyPoints(creatorUser.platformId, existedOrder.customerId, existedLoyaltyPointPaymentMethodInPaymentMethod.amount);
    // }

    const listOrderPayments = paymentUpdateData.orderPayments.map((item) => ({
      ...item,
      platformId: existedOrder.platformId,
    }));

    const listOrderBarcodes = await this.orderRepository.getOrderBarcodesByOrderId(creatorUser.platformId, id);

    const isPaymentWithTwoStepInStock = listOrderBarcodes.length > 0 && listOrderBarcodes[0].id !== null;

    if (isPaymentWithTwoStepInStock) {
      // Check if barcode valid in warehouse and stock zone
    }

    const {
      orderItemsWithServiceProducts,
      orderItemsWithServiceProductCombos,
      orderItemsWithPhysicalProducts,
    } = await this.GroupOrderItemsByProductType(existedOrder);

    const sellingOrder = await this.orderRepository.findByCode(creatorUser.platformId, existedOrder.referenceCode, true, true);

    let updatedStatusOrder;
    if (!isPaymentWithTwoStepInStock && this.checkValidRequestQuantity(orderItemsWithPhysicalProducts)) updatedStatusOrder = OrderStatus.REFUNDED;
    else updatedStatusOrder = OrderStatus.IMPORTED;

    // Begin Distributed Transaction
    const rollbackItems: IRollbackItems = {};

    // Update order payment
    let order;
    try {
      order = await this.orderRepository.updateOrderPayment(creatorUser.platformId, id, paymentUpdateData.cashierId ? {
        id: paymentUpdateData.cashierId,
        name: paymentUpdateData.cashierName,
      } : {
        id: creatorUser.id,
        name: creatorUser.name,
      }, updatedStatusOrder, listOrderPayments);
      rollbackItems.orderId = order.id;
    } catch {
      this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.ORDER.UPDATE_ORDER_PAYMENT_FAILED);
    }

    const returnedCombos = orderItemsWithServiceProductCombos?.filter((item) => item.quantity > 0);

    // ---------------------------------------------------------- Create service wallets --------------------------------------------------
    // Handle product combo service to update service wallets
    if (returnedCombos.length > 0) {
      const updatedQuantities: { isSingle: boolean, comboId: number, productId: number; quantity: number }[] = [];

      const originalOrderItems = (await this.orderRepository.findByCode(creatorUser.platformId, existedOrder.referenceCode, true))?.orderServiceItems;

      returnedCombos.forEach((item) => {
        const originalItem = originalOrderItems?.find((one) => one.productId === item.productId);
        (originalItem?.components as {
          options: {
            productId: number,
            productName: string,
            quantity: number,
            sku: string,
          }[],
          selectedIndex: number,
        }[])?.forEach((component) => {
          const selectedIndex = component.selectedIndex > -1 ? component.selectedIndex : 0;
          const selectedOption = component.options?.[selectedIndex];

          updatedQuantities.push({
            isSingle: false,
            comboId: item.productId,
            productId: selectedOption.productId,
            quantity: item.quantity * selectedOption.quantity,
          });
        });
      });

      if (updatedQuantities.length !== 0) {
        const updateServiceWalletsBody = new UpdateQuantitiesInServiceWalletsGrpcRequest({
          platformId: creatorUser.platformId,
          orderId: sellingOrder.id,
          body: updatedQuantities.map((item) => ({
            isSingle: item.isSingle,
            productId: item.productId,
            comboId: item.comboId,
            quantity: item.quantity,
          })),
          isDeduct: paymentUpdateData.isDeduct,
        });

        const updateServiceWallets = this.clinicGrpcClient.updateQuantitiesInServiceWalletsGrpc(updateServiceWalletsBody);

        try {
          const serviceWalletForRollBackBody = new GetListServiceWalletForRollbackGrpcRequest({
            platformId: creatorUser.platformId,
            customerId: sellingOrder.customerId,
            productIds: [],
            comboIds: returnedCombos.map((item) => item.productId),
          });

          const serviceWalletForRollBack = this.clinicGrpcClient.getListServiceWalletForRollbackGrpc(serviceWalletForRollBackBody);

          const serviceWalletForRollBackResult = new GetListServiceWalletForRollbackGrpcResponse(await lastValueFrom(serviceWalletForRollBack));

          await firstValueFrom(updateServiceWallets);
          rollbackItems.updatedComboServiceWallets = serviceWalletForRollBackResult.serviceWallets; // Lấy dữ liệu trước khi update rồi rollback
        } catch (error) {
          this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
          throw new BaseException(Errors.CLINIC.UPDATE_SERVICE_WALLETS_FAILED);
        }
      }
    }

    // Handle product service to update service wallets
    const returnedSingleProducts = orderItemsWithServiceProducts?.filter((item) => item.quantity > 0);
    if (returnedSingleProducts.length > 0) {
      const updatedQuantities: { isSingle: boolean, productId: number, quantity: number }[] = [];

      returnedSingleProducts.forEach((item) => {
        updatedQuantities.push({
          isSingle: true,
          productId: item.productId,
          quantity: item.quantity,
        });
      });

      if (updatedQuantities.length !== 0) {
        const updateServiceWalletsBody = new UpdateQuantitiesInServiceWalletsGrpcRequest({
          platformId: creatorUser.platformId,
          orderId: sellingOrder.id,
          body: updatedQuantities.map((item) => ({
            isSingle: item.isSingle,
            productId: item.productId,
            quantity: item.quantity,
          })),
          isDeduct: paymentUpdateData.isDeduct,
        });

        const updateServiceWallets = this.clinicGrpcClient.updateQuantitiesInServiceWalletsGrpc(updateServiceWalletsBody);

        try {
          const serviceWalletForRollBackBody = new GetListServiceWalletForRollbackGrpcRequest({
            platformId: creatorUser.platformId,
            customerId: sellingOrder.customerId,
            productIds: returnedSingleProducts.map((item) => item.productId),
          });

          const serviceWalletForRollBack = this.clinicGrpcClient.getListServiceWalletForRollbackGrpc(serviceWalletForRollBackBody);

          const serviceWalletForRollBackResult = new GetListServiceWalletForRollbackGrpcResponse(await lastValueFrom(serviceWalletForRollBack));

          await firstValueFrom(updateServiceWallets);
          rollbackItems.updatedSingleServiceWallets = serviceWalletForRollBackResult.serviceWallets; // Lấy dữ liệu trước khi update rồi rollback
        } catch (error) {
          this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
          throw new BaseException(Errors.CLINIC.UPDATE_SERVICE_WALLETS_FAILED);
        }
      }
    }

    // TODO: Update return quantity in order items
    // ---------------------------------------------------------- Create import request and transaction --------------------------------------------------
    if (orderItemsWithPhysicalProducts.length > 0 && this.checkValidRequestQuantity(orderItemsWithPhysicalProducts)) {
      const validOrderItems = orderItemsWithPhysicalProducts.filter((item) => item.quantity > 0);

      // Create import request
      const importRequestBody = new CreateImportRequestRequest({
        creatorUser,
        body: {
          referenceCode: existedOrder.code,
          typeId: requestType.id,
          warehouseId: existedOrder.warehouseId,
          note: 'Auto create import request from return order',
          items: validOrderItems.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            uomId: item.uomId,
            uomName: item.uomName,
            lineItemId: item.itemLineId,
            requestedQuantity: item.quantity,
          })),
        },
      });

      const importRequest = this.warehouseGrpcClient.createImportRequest(importRequestBody);

      try {
        const result = new CreateImportRequestResponse(await firstValueFrom(importRequest));

        rollbackItems.importRequestId = result.createdImportRequestId;
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_CREATE_FAILED);
      }
      const validBarcodes = listOrderBarcodes.filter((barcode) => validOrderItems.some(({ productId }) => productId === barcode.productId));

      if (isPaymentWithTwoStepInStock && validBarcodes.length > 0) {
        // import transaction
        const importTransactionBody = new CreateImportTransactionRequest({
          creatorUser,
          body: {
            requestId: rollbackItems.importRequestId,
            stockZoneId: existedOrder.stockZoneId,
            transactionItems: validBarcodes.map((item) => ({
              itemLineId: item.itemLineId,
              barcodeId: item.barcodeId,
              quantity: item.quantity,
            })),
          },
        });

        const importTransaction = this.warehouseGrpcClient.createImportTransaction(importTransactionBody);

        try {
          const result = new CreateImportTransactionResponse(await firstValueFrom(importTransaction));
          rollbackItems.importTransactionId = result.createdImportTransactionId;
        } catch (error) {
          this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
          throw new BaseException(Errors.WAREHOUSE.IMPORT_TRANSACTION_CREATE_FAILED);
        }
      }
    }

    // ---------------------------------------------------------- Create loyalty point transaction --------------------------------------------------
    try {
      const result = await this.createLoyaltyPointTransaction(creatorUser.platformId, existedOrder, {
        type: 'refund_earning',
        accumulatedPoint: (-1) * Number(existedOrder.totalAmount),
        loyaltyPoint: (-1) * calculatedLoyaltyPoints,
      });
      rollbackItems.loyaltyPointTransactionId = result.createdLoyaltyPointTransactionId;
    } catch {
      this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.CREATE_LOYALTY_POINT_TRANSACTION_FAILED);
    }

    // ---------------------------------------------------------- Update Prescription if existed --------------------------------------------------
    try {
      if (existedOrder.referenceCode) {
        if (sellingOrder.referenceCode && sellingOrder.orderType === OrderType.SO) {
          const listProducts = [];

          existedOrder.orderItems.forEach((item) => {
            const index = listProducts.findIndex((product) => product.productId === item.productId);
            if (index !== -1) {
              listProducts[index].quantity += item.quantity;
            } else {
              listProducts.push(item);
            }
          });

          const updateItems = listProducts?.map((product) => ({
            productId: product.productId,
            actualPurchaseQuantity: product.quantity,
          }));

          await this.updateActualPurchaseQuantityInPrescription(
            {
              platformId: creatorUser.platformId,
              prescriptionCode: sellingOrder.referenceCode,
              body: updateItems,
              operation: 'decrement',
            },
            rollbackItems,
          );
        }
      }
    } catch (e) {
      this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.UPDATE_ACTUAL_PURCHASE_QUANTITY_FAILED);
    }

    // ---------------------------------------------------------- Update customer loyalty points --------------------------------------------------
    const updateCustomerPointRequest = new UpdateCustomerPointRequest({
      platformId: creatorUser.platformId,
      customerId: existedOrder.customerId,
      body: {
        accumulatedPointDelta: existedOrder.orderType === OrderType.SO ? Number(existedOrder.totalAmount) : (-1) * Number(existedOrder.totalAmount),
        loyaltyPointDelta: existedOrder.orderType === OrderType.SO ? calculatedLoyaltyPoints : (-1) * calculatedLoyaltyPoints,
      },
    });

    const updateCustomerPoint = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateCustomerPointRequest);

    try {
      await firstValueFrom(updateCustomerPoint);
      rollbackItems.customerLoyaltyPoints = {
        platformId: creatorUser.platformId,
        customerId: existedOrder.customerId,
        body: {
          rollbackAccumulatedPointDelta: existedOrder.orderType === OrderType.SO ? (-1) * Number(existedOrder.totalAmount) : Number(existedOrder.totalAmount),
          rollbackLoyaltyPointDelta: existedOrder.orderType === OrderType.SO ? (-1) * calculatedLoyaltyPoints : calculatedLoyaltyPoints,
        },
      };
    } catch (error) {
      this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
      throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
    }

    // ---------------------------------------------------------- Update customer loyalty points with loyalty point payment --------------------------------------------------
    if (existedLoyaltyPointPaymentMethodInPaymentMethod) {
      // update customer loyalty point when use loyalty point to pay order
      const updateCustomerPointWithLoyaltyPointPaymentRequest = new UpdateCustomerPointRequest({
        platformId: creatorUser.platformId,
        customerId: existedOrder.customerId,
        body: {
          accumulatedPointDelta: 0,
          loyaltyPointDelta: existedLoyaltyPointPaymentMethodInPaymentMethod.amount,
        },
      });

      const updateCustomerPointWithLoyaltyPointPayment = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateCustomerPointWithLoyaltyPointPaymentRequest);

      try {
        await firstValueFrom(updateCustomerPointWithLoyaltyPointPayment);

        rollbackItems.customerLoyaltyPointsWithLoyaltyPointPayment = {
          platformId: creatorUser.platformId,
          customerId: existedOrder.customerId,
          body: {
            rollbackLoyaltyPointDelta: (-1) * existedLoyaltyPointPaymentMethodInPaymentMethod.amount,
          },
        };
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
      }

      // Create consumption loyalty point transaction
      try {
        const result = await this.createLoyaltyPointTransaction(creatorUser.platformId, existedOrder, {
          type: 'refund_consumption',
          accumulatedPoint: 0,
          loyaltyPoint: existedLoyaltyPointPaymentMethodInPaymentMethod.amount,
        });
        rollbackItems.consumptionLoyaltyPointTransactionId = result.createdLoyaltyPointTransactionId;
      } catch (error) {
        this.rollbackUpdateOrderPayment(creatorUser.platformId, rollbackItems);
        throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.CREATE_LOYALTY_POINT_TRANSACTION_FAILED);
      }
    }

    // Add to queue for electronic invoice preparation only if order has no physical products with quantity > 0
    // Physical products will be added to queue after export transaction is created
    const hasPhysicalProductsWithQuantity = orderItemsWithPhysicalProducts.some((item) => item.quantity && Number(item.quantity) > 0);
    if (!hasPhysicalProductsWithQuantity) {
      await this.orderQueueJobsService.enqueue(creatorUser.platformId, 'prepareElectronicInvoice', existedOrder.id, (new Date(Date.now() + this.orderToInvoiceDelay * 60 * 1000)).toISOString());
    }

    return order;
  }

  private checkValidRequestQuantity(orderItemsWithPhysicalProducts: any[]): boolean {
    if (orderItemsWithPhysicalProducts.length === 0) return false;
    return orderItemsWithPhysicalProducts.some((item) => item.quantity > 0);
  }

  private async validatePaymentMethodExistence(platformId: number, listPaymentMethodIds: number[]) {
    const isPaymentMethodExistence = await this.categoriesRepository.checkCategoriesExistence(
      listPaymentMethodIds,
      platformId,
      'payment_method',
    );

    if (!isPaymentMethodExistence) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }
  }

  private async validateDuplicatePaymentMethod(listPaymentMethodIds: number[]) {
    const isDuplicatePaymentMethod = listPaymentMethodIds.some((item, index) => listPaymentMethodIds.indexOf(item) !== index);

    if (isDuplicatePaymentMethod) {
      throw new BaseException(Errors.ORDER.DUPLICATE_PAYMENT_METHOD);
    }
  }

  private async validateTotalAmountInPayment(totalAmountOrder: number, paymentUpdateData: UpdateOrderPaymentDto) {
    const calculateTotalAmountInPayment = paymentUpdateData.orderPayments.reduce((acc, item) => acc + item.amount, 0);

    if (calculateTotalAmountInPayment !== Number(totalAmountOrder)) {
      throw new BaseException(Errors.ORDER.TOTAL_AMOUNT_NOT_MATCH);
    }
  }

  private async checkTotalPaymentAmountEqualToOrderAmount(orderAmount: number, paymentAmount: number[]) {
    const calculateTotalAmountInPayment = paymentAmount.reduce((acc, item) => acc + item, 0);

    if (calculateTotalAmountInPayment !== orderAmount) {
      throw new BaseException(Errors.ORDER.TOTAL_AMOUNT_NOT_MATCH);
    }
  }

  async getCalculatedLoyaltyPoints(platformId: number, orderItems: OrderServiceItem[], tierId: number) {
    const getCalculatedLoyaltyPointsRequest = new GetCalculatedLoyaltyPointsRequest({
      platformId,
      items: orderItems?.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.priceAfterDiscount,
      })),
      tierId,
    });

    const getCalculatedLoyaltyPoints = this.productGrpcClient.getCalculatedLoyaltyPoints(getCalculatedLoyaltyPointsRequest);

    try {
      const totalLoyaltyPoints = new GetCalculatedLoyaltyPointsResponse(await lastValueFrom(getCalculatedLoyaltyPoints));
      return totalLoyaltyPoints.total;
    } catch (error) {
      throw new BaseException(Errors.PRODUCT.LOYALTY_POINT_NOT_FOUND);
    }
  }

  private async GroupOrderItemsByProductType(existedOrder: any) {
    const existedOrderItems = JSON.parse(JSON.stringify(existedOrder.orderItems ?? []));
    const orderItemsWithServiceProducts = [];
    const orderItemsWithServiceProductCombos = [];
    const orderItemsWithPhysicalProducts = [];
    const orderItemsWithNonPhysicalProducts = [];
    existedOrderItems.forEach((item) => {
      switch (item.productTypeName) {
        case ProductTypeNames.PRODUCT:
          orderItemsWithPhysicalProducts.push(item);
          break;
        case ProductTypeNames.COMBO_PRODUCT:
          orderItemsWithPhysicalProducts.push(item);
          break;
        case ProductTypeNames.NON_PHYSICAL:
          orderItemsWithNonPhysicalProducts.push(item);
          break;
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
      orderItemsWithPhysicalProducts,
      orderItemsWithNonPhysicalProducts,
    };
  }

  async checkCustomerLoyaltyPoints(platformId: number, customerId: number, amount: number) {
    const findCustomerByIdRequest = new FindCustomerByIdRequest({
      platformId,
      customerId,
    });

    const findCustomerById = this.customerGrpcClient.findCustomerById(findCustomerByIdRequest);

    const findCustomerByIdResponse = new FindCustomerByIdResponse(await lastValueFrom(findCustomerById));

    if (amount > findCustomerByIdResponse.loyaltyPoint) {
      throw new BaseException(Errors.ORDER.LOYALTY_POINTS_NOT_ENOUGH);
    }
  }

  async createLoyaltyPointTransaction(platformId: number, existedOrder, body: {
    type: string;
    accumulatedPoint: number;
    loyaltyPoint: number;
  }) {
    const loyaltyPointTransactionBody = new CreateLoyaltyPointTransactionRequest(
      {
        platformId,
        body: {
          customerId: existedOrder.customerId,
          tierId: existedOrder.customerTierId,
          orderId: existedOrder.id,
          orderCode: existedOrder.code,
          type: body.type,
          accumulatedPoint: body.accumulatedPoint,
          loyaltyPoint: body.loyaltyPoint,
        },
      },
    );

    const loyaltyPointTransaction = this.customerGrpcClient.createLoyaltyPointTransaction(loyaltyPointTransactionBody);

    const result = new CreateLoyaltyPointTransactionResponse(await firstValueFrom(loyaltyPointTransaction));
    return { createdLoyaltyPointTransactionId: result.createdLoyaltyPointTransactionId };
  }

  async updateActualPurchaseQuantityInPrescription(
    data: {
      platformId: number,
      prescriptionCode: string,
      body: {
        productId: number,
        actualPurchaseQuantity: number,
      }[],
      operation: 'increment' | 'decrement'
    },
    rollbackItems: IRollbackItems,
  ) {
    const {
      platformId, prescriptionCode, body, operation,
    } = data;
    const updatePrescriptionBody = new UpdateActualPurchaseQuantityInPrescriptionRequest({
      platformId,
      prescriptionCode,
      body,
      operation,
    });

    const updatePrescription = this.clinicGrpcClient.updateActualPurchaseQuantityInPrescription(updatePrescriptionBody);

    try {
      await firstValueFrom(updatePrescription);
      rollbackItems.updatedPrescription = data;
    } catch (error) {
      this.rollbackUpdateOrderPayment(platformId, rollbackItems);
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.UPDATE_ACTUAL_PURCHASE_QUANTITY_FAILED);
    }

    return rollbackItems;
  }

  async createPrescriptionItems(
    data: {
      platformId: number,
      prescriptionId: number,
      body: any[],
    },
    rollbackItems: IRollbackItems,
  ) {
    const {
      platformId, prescriptionId, body,
    } = data;
    const requestBody = new CreatePrescriptionItemsRequest({
      platformId,
      prescriptionId,
      body,
    });

    const createPrescriptionItems = this.clinicGrpcClient.createPrescriptionItems(requestBody);

    try {
      await firstValueFrom(createPrescriptionItems);
      rollbackItems.createdPrescriptionItems = {
        prescriptionId,
      };
    } catch (error) {
      this.rollbackUpdateOrderPayment(platformId, rollbackItems);
      throw new BaseException(Errors.CLINIC.PRESCRIPTION.CREATE_PRESCRIPTION_ITEMS_FAILED);
    }

    return rollbackItems;
  }

  async rollbackUpdateOrderPayment(platformId: number, rollbackItems: IRollbackItems) {
    const {
      orderId,
      serviceWalletIds,
      updatedSingleServiceWallets,
      updatedComboServiceWallets,
      updatedOrder,
      exportRequestId,
      exportTransactionId,
      importRequestId,
      importTransactionId,
      loyaltyPointTransactionId,
      customerLoyaltyPoints,
      customerLoyaltyPointsWithLoyaltyPointPayment,
      consumptionLoyaltyPointTransactionId,
      updatedPrescription,
      createdPrescriptionItems,
      updatedPromotions,
      createdAmbassadorVoucherUsage,
    } = rollbackItems;

    if (orderId) {
      try {
        await this.orderRepository.rollbackUpdateOrderPayment(platformId, orderId);
      } catch {
        throw new BaseException(Errors.ORDER.ROLLBACK_ORDER_FAILED);
      }
    }

    if (serviceWalletIds) {
      try {
        await firstValueFrom(this.clinicGrpcClient.deleteServiceWalletsByIds(new DeleteServiceWalletsRequest(
          {
            platformId,
            serviceWalletIds,
          },
        )));
      } catch {
        throw new BaseException(Errors.CLINIC.DELETE_SERVICE_WALLETS_FAILED);
      }
    }

    let updatedServiceWallets = [];
    if (updatedSingleServiceWallets) updatedServiceWallets = [...updatedServiceWallets, ...updatedSingleServiceWallets];
    if (updatedComboServiceWallets) updatedServiceWallets = [...updatedServiceWallets, ...updatedComboServiceWallets];

    if (updatedServiceWallets.length !== 0) {
      const updateServiceWalletsBody = new RollbackQuantitiesInServiceWalletsGrpcRequest({
        platformId,
        body: updatedServiceWallets,
      });

      try {
        await firstValueFrom(this.clinicGrpcClient.rollbackQuantitiesInServiceWalletsGrpc(updateServiceWalletsBody));
      } catch {
        throw new BaseException(Errors.CLINIC.UPDATE_SERVICE_WALLETS_FAILED);
      }
    }

    if (updatedOrder) {
      try {
        await this.orderRepository.updateOrderStatus(platformId, orderId, OrderStatus.NEW);
      } catch {
        throw new BaseException(Errors.ORDER.UPDATE_ORDER_STATUS_FAILED);
      }
    }

    if (exportRequestId) {
      try {
        await firstValueFrom(this.warehouseGrpcClient.deleteExportRequestById(new DeleteExportRequestRequest(
          {
            platformId,
            exportRequestId,
          },
        )));
      } catch {
        throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_DELETE_FAILED);
      }
    }

    if (exportTransactionId) {
      try {
        await firstValueFrom(this.warehouseGrpcClient.deleteExportTransactionById(new DeleteExportTransactionRequest(
          {
            platformId,
            exportTransactionId,
          },
        )));
      } catch {
        throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_DELETE_FAILED);
      }
    }

    if (importRequestId) {
      try {
        await firstValueFrom(this.warehouseGrpcClient.deleteImportRequestById(new DeleteImportRequestRequest(
          {
            platformId,
            importRequestId,
          },
        )));
      } catch {
        throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_DELETE_FAILED);
      }
    }

    if (importTransactionId) {
      try {
        await firstValueFrom(this.warehouseGrpcClient.deleteImportTransactionById(new DeleteImportTransactionRequest(
          {
            platformId,
            importTransactionId,
          },
        )));
      } catch {
        throw new BaseException(Errors.WAREHOUSE.IMPORT_TRANSACTION_DELETE_FAILED);
      }
    }

    if (loyaltyPointTransactionId) {
      try {
        await firstValueFrom(this.customerGrpcClient.deleteLoyaltyPointTransactionById(new DeleteLoyaltyPointTransactionRequest(
          {
            platformId,
            loyaltyPointTransactionId,
          },
        )));
      } catch {
        throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.DELETE_LOYALTY_POINT_TRANSACTION_FAILED);
      }
    }

    if (customerLoyaltyPoints) {
      const updateCustomerPointRequest = new UpdateCustomerPointRequest({
        platformId: customerLoyaltyPoints.platformId,
        customerId: customerLoyaltyPoints.customerId,
        body: {
          accumulatedPointDelta: customerLoyaltyPoints.body.rollbackAccumulatedPointDelta,
          loyaltyPointDelta: customerLoyaltyPoints.body.rollbackLoyaltyPointDelta,
        },
      });
      const rollbackUpdateCustomerPoint = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateCustomerPointRequest);

      try {
        await firstValueFrom(rollbackUpdateCustomerPoint);
      } catch (error) {
        throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
      }
    }

    if (customerLoyaltyPointsWithLoyaltyPointPayment) {
      const updateCustomerPointWithLoyaltyPointPaymentRequest = new UpdateCustomerPointRequest({
        platformId: customerLoyaltyPointsWithLoyaltyPointPayment.platformId,
        customerId: customerLoyaltyPointsWithLoyaltyPointPayment.customerId,
        body: {
          accumulatedPointDelta: 0,
          loyaltyPointDelta: customerLoyaltyPointsWithLoyaltyPointPayment.body.rollbackLoyaltyPointDelta,
        },
      });

      const rollbackUpdateCustomerPointWithLoyaltyPointPayment = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateCustomerPointWithLoyaltyPointPaymentRequest);

      try {
        await firstValueFrom(rollbackUpdateCustomerPointWithLoyaltyPointPayment);
      } catch (error) {
        throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
      }
    }

    if (consumptionLoyaltyPointTransactionId) {
      try {
        await firstValueFrom(this.customerGrpcClient.deleteLoyaltyPointTransactionById(new DeleteLoyaltyPointTransactionRequest(
          {
            platformId,
            loyaltyPointTransactionId: consumptionLoyaltyPointTransactionId,
          },
        )));
      } catch {
        throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.DELETE_LOYALTY_POINT_TRANSACTION_FAILED);
      }
    }

    if (updatedPrescription) {
      await this.updateActualPurchaseQuantityInPrescription(
        {
          ...updatedPrescription,
          operation: updatedPrescription.operation === 'increment' ? 'decrement' : 'increment',
        },
        {},
      );
    }

    if (createdPrescriptionItems) {
      await firstValueFrom(this.clinicGrpcClient.deletePrescriptionAdditionalItems(new DeletePrescriptionAdditionalItemsRequest({ prescriptionId: createdPrescriptionItems.prescriptionId })));
    }

    if (updatedPromotions) {
      const updateSpentAmountInPromotionsRequest = new UpdateSpentAmountInPromotionsRequest({
        creatorUser: {
          platformId,
        },
        promotions: updatedPromotions,
      });

      try {
        await firstValueFrom(this.promotionGrpcClient.updateSpentAmountInPromotions(updateSpentAmountInPromotionsRequest));
      } catch {
        throw new BaseException(Errors.ORDER.UPDATE_SPENT_AMOUNT_IN_PROMOTIONS_FAILED);
      }
    }

    if (createdAmbassadorVoucherUsage) {
      try {
        await firstValueFrom(this.promotionGrpcClient.deleteAmbassadorVoucherUsage(new DeleteAmbassadorVoucherUsageRequest({
          platformId: createdAmbassadorVoucherUsage.platformId,
          voucherId: createdAmbassadorVoucherUsage.voucherId,
          customerId: createdAmbassadorVoucherUsage.customerId,
        })));
      } catch {
        throw new BaseException(Errors.PROMOTION.DELETE_AMBASSADOR_VOUCHER_USAGE_FAILED);
      }
    }
  }

  async rollbackUpdatePaymentMethod(platformId: number, rollbackItems: IRollbackUpdatePaymentMethod) {
    const {
      customerLoyaltyPoints,
      oldLoyaltyPointTransactionId,
      newLoyaltyPointTransactionId,
    } = rollbackItems;

    if (customerLoyaltyPoints) {
      const updateCustomerPointRequest = new UpdateCustomerPointRequest({
        platformId: customerLoyaltyPoints.platformId,
        customerId: customerLoyaltyPoints.customerId,
        body: {
          accumulatedPointDelta: customerLoyaltyPoints.body.rollbackAccumulatedPointDelta,
          loyaltyPointDelta: customerLoyaltyPoints.body.rollbackLoyaltyPointDelta,
        },
      });
      const rollbackUpdateCustomerPoint = this.customerGrpcClient.updateCustomerLoyaltyPoints(updateCustomerPointRequest);

      try {
        await firstValueFrom(rollbackUpdateCustomerPoint);
      } catch (error) {
        throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_POINT_FAILED);
      }
    }

    if (oldLoyaltyPointTransactionId) {
      try {
        await firstValueFrom(this.customerGrpcClient.deleteLoyaltyPointTransactionById(new DeleteLoyaltyPointTransactionRequest(
          {
            platformId,
            loyaltyPointTransactionId: oldLoyaltyPointTransactionId,
          },
        )));
      } catch {
        throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.DELETE_LOYALTY_POINT_TRANSACTION_FAILED);
      }
    }

    if (newLoyaltyPointTransactionId) {
      try {
        await firstValueFrom(this.customerGrpcClient.deleteLoyaltyPointTransactionById(new DeleteLoyaltyPointTransactionRequest(
          {
            platformId,
            loyaltyPointTransactionId: newLoyaltyPointTransactionId,
          },
        )));
      } catch {
        throw new BaseException(Errors.LOYALTY_POINT_TRANSACTION.DELETE_LOYALTY_POINT_TRANSACTION_FAILED);
      }
    }
  }

  async updateCashier(platformId: number, id: number, data: UpdateCashierParams) {
    const existedOrder = await this.orderRepository.findByIdWithLatestPayment(platformId, id);

    if (!existedOrder) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    if (existedOrder.orderType !== OrderType.SO) {
      throw new BaseException(Errors.ORDER.ORDER_TYPE_NOT_FOUND);
    }

    if (existedOrder.orderServicePayments.length === 0 ||
      (existedOrder.status !== OrderStatus.PAID && existedOrder.status !== OrderStatus.EXPORTED)) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_PAID);
    }

    const nextMonth5th = moment(existedOrder.createdAt).tz('Asia/Ho_Chi_Minh').add(1, 'month').date(5)
      .endOf('day');
    if (moment().tz(TIMEZONE_VN).isAfter(nextMonth5th)) {
      throw new BaseException(Errors.ORDER.UPDATE_PERIOD_EXPIRED);
    }

    if (existedOrder.cashierId === data.cashierId) {
      return existedOrder;
    }

    const updatedOrder = await this.orderRepository.updateCashier(platformId, id, data);
    await Promise.all([
      this.updateCashierOrConsultorReport(platformId, updatedOrder.code),
      this.updateCashierForVisit(platformId, existedOrder.visitId, {
        cashierStaffId: data.cashierId,
        cashierStaffName: data.cashierName,
      }),
    ]);

    return updatedOrder;
  }

  async updatePreviousLoyaltyPoint(platformId: number, orderId: number, customerId: number) {
    const findCustomerByIdBody = new FindCustomerByIdRequest(
      {
        platformId,
        customerId,
      },
    );

    const findCustomerById = this.customerGrpcClient.findCustomerById(findCustomerByIdBody);

    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(findCustomerById),
    );

    if (!customer) {
      throw new BaseException(Errors.ORDER.CUSTOMER_NOT_FOUND);
    }

    return this.orderRepository.updatePreviousLoyaltyPoint(platformId, orderId, customer.loyaltyPoint);
  }

  async updateCashierOrConsultorReport(platformId: number, orderCode: string) {
    const updateCashierOrConsultorBody = new UpdateCashierOrConsultorRequest(
      {
        platformId,
        orderCode,
      },
    );

    const updateCashierOrConsultor = await this.reportGrpcClient.updateCashierOrConsultor(updateCashierOrConsultorBody);

    return new UpdateCashierOrConsultorResponse(
      await firstValueFrom(updateCashierOrConsultor),
    );
  }

  async updateCashierForVisit(platformId: number, visitId: number, {
    cashierStaffId,
    cashierStaffName,
  }: {
    cashierStaffId: number;
    cashierStaffName: string;
  }) {
    if (visitId) {
      const updateVisitCashierBody = new UpdateVisitCashierRequest({
        platformId,
        visitId,
        cashierStaffId,
        cashierStaffName,
      });

      try {
        await firstValueFrom(this.clinicGrpcClient.updateVisitCashier(updateVisitCashierBody));
      } catch {
        throw new BaseException(Errors.CLINIC.UPDATE_VISIT_CASHIER_FAILED);
      }
    }

    return {
      visitId,
    };
  }
}
