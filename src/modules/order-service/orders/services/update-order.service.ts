import { Inject, Injectable, OnModuleInit } from '@nestjs/common';

import { Errors, ProductTypeNames } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { OrderStatus, OrderType, Prisma } from '@prisma/client';

import { CheckAvailableQuantityRequest, CheckAvailableQuantityResponse } from '@n-protos/gen/src/protos/warehouse-services_pb';
import { ClientGrpc } from '@nestjs/microservices';
import moment from 'moment-timezone';
import { lastValueFrom } from 'rxjs';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { UpdateOrderDto, UpdateOrderWithBarcodesDto } from '../dtos';
import { UpdateConsultorDto } from '../dtos/update-consultor.dto';
import { OrderRepository } from '../orders.repository';
import { UpdateOrderPaymentService } from './update-order-payment.service';
import { CreateOrderService } from './create-order.service';

@Injectable()
export class UpdateOrderService implements OnModuleInit {
  protected warehouseGrpcClient;

  constructor(
    protected readonly orderRepository: OrderRepository,
    protected readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    protected readonly updateOrderPaymentService: UpdateOrderPaymentService,
    protected readonly createOrderService: CreateOrderService,
    @Inject('WAREHOUSE_GRPC_SERVICE') protected readonly warehouseGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.warehouseGrpcClient = this.warehouseGrpc.getService('WarehouseServices');
  }

  async updateOrderWithBarcodes(platformId: number, id: number, orderUpdateData: UpdateOrderWithBarcodesDto) {
    const { order: existedOrder } = await this.orderRepository.findById(platformId, id, true, true);

    const { orderItems: oldOrderItems } = existedOrder;

    const listOrderItemIds = oldOrderItems.map((item) => item.id);

    await this.validateUpdateOrder(existedOrder);

    await this.validateOrderItemsQuantity(orderUpdateData.orderItems.map((item) => item.quantity));

    const {
      orderItems,
      ...rest
    } = orderUpdateData;

    let listOrderItems = orderItems.map((item) => ({
      ...item,
      platformId,
      priceAfterDiscount: Math.max(0, item.sellingPrice - ((item.discountRate / 100) * item.sellingPrice + item.discountAmount)),
      itemBarcodes: item.itemBarcodes.map((barcode) => ({
        ...barcode,
        platformId,
        itemLineId: item.itemLineId,
      })),
    }));

    if (existedOrder.orderType === OrderType.SO && existedOrder.referenceCode) {
      listOrderItems = await this.createOrderService.populateComboServiceComponentsFromPrescription(platformId, listOrderItems, existedOrder.referenceCode);
    }

    let sellingOrder;
    if (existedOrder.orderType === OrderType.SO) {
      const listOrderItemsWithProductTypePhysical = listOrderItems.filter((item) => item.productTypeName === ProductTypeNames.PRODUCT || item.productTypeName === ProductTypeNames.COMBO_PRODUCT);

      if (listOrderItemsWithProductTypePhysical.length > 0) {
        await this.validateOrderItemQuantitiesInWarehouse(
          platformId,
          existedOrder.warehouseId,
          listOrderItemsWithProductTypePhysical.map((item) => ({
            productId: item.productId,
            requestedQuantity: item.quantity,
          })),
        );
      }
    }
    if (existedOrder.orderType === OrderType.SOR) {
      sellingOrder = await this.orderRepository.findByCode(platformId, existedOrder.referenceCode);
    }

    const loyaltyPoint = await this.updateOrderPaymentService.getCalculatedLoyaltyPoints(platformId, listOrderItems, existedOrder.customerTierId);

    return this.txHost.withTransaction(async () => {
      await this.orderRepository.deleteOrderBarcodes(platformId, listOrderItemIds);

      const result = await this.orderRepository.updateOrder(
        platformId,
        id,
        {
          ...rest,
          loyaltyPoint,
        },
        listOrderItems.map((item) => ({
          ...item,
          itemBarcodes: undefined,
          components: existedOrder.orderType === OrderType.SO ? item.components as unknown as Prisma.InputJsonObject : Prisma.JsonNull,
        })),
      );

      // Only create barcodes for physical products
      const listOrderBarcodes = listOrderItems.filter((item) => item.productTypeName === ProductTypeNames.PRODUCT || item.productTypeName === ProductTypeNames.COMBO_PRODUCT);

      if (listOrderBarcodes.length > 0) {
        const createOrderBarcodes = listOrderBarcodes.map((item) => item.itemBarcodes.map(
          (barcode) => ({
            itemId: result.orderServiceItems.find((orderItem) => orderItem.itemLineId === item.itemLineId).id,
            ...barcode,
          }),
        )).flat();

        await this.orderRepository.createOrderBarcodes(createOrderBarcodes);
      }

      if (existedOrder.orderType === OrderType.SOR) {
        await this.updateReturnQuantityInSellingOrderWhenUpdateSellingOrderReturn(
          platformId,
          sellingOrder.id,
          existedOrder,
          listOrderItems,
        );
      }

      return result;
    });
  }

  async updateOrder(platformId: number, id: number, orderUpdateData: UpdateOrderDto) {
    console.log('orderUpdateData', JSON.stringify(orderUpdateData));
    const { order: existedOrder } = await this.orderRepository.findById(platformId, id, true, true, true);

    await this.validateUpdateOrder(existedOrder);

    await this.validateOrderItemsQuantity(orderUpdateData.orderItems.map((item) => item.quantity));

    const {
      orderItems,
      ...rest
    } = orderUpdateData;

    let listOrderItems = orderItems.map((item) => ({
      ...item,
      priceAfterDiscount: Math.max(0, item.sellingPrice - ((item.discountRate / 100) * item.sellingPrice + item.discountAmount)),
      platformId,
    }));

    if (existedOrder.orderType === OrderType.SO && existedOrder.referenceCode) {
      listOrderItems = await this.createOrderService.populateComboServiceComponentsFromPrescription(platformId, listOrderItems, existedOrder.referenceCode);
    }

    let sellingOrder;
    if (existedOrder.orderType === OrderType.SOR) {
      sellingOrder = await this.orderRepository.findByCode(platformId, existedOrder.referenceCode);
    }

    const loyaltyPoint = await this.updateOrderPaymentService.getCalculatedLoyaltyPoints(platformId, listOrderItems, existedOrder.customerTierId);

    return this.txHost.withTransaction(async () => {
      const updatedOrder = await this.orderRepository.updateOrder(
        platformId,
        id,
        {
          ...rest,
          loyaltyPoint,
        },
        listOrderItems.map((item) => ({
          ...item,
          components: existedOrder.orderType === OrderType.SO ? item.components as unknown as Prisma.InputJsonObject : Prisma.JsonNull,
        })),
      );

      if (existedOrder.orderType === OrderType.SOR) {
        await this.updateReturnQuantityInSellingOrderWhenUpdateSellingOrderReturn(
          platformId,
          sellingOrder.id,
          existedOrder,
          listOrderItems,
        );
      }

      return updatedOrder;
    });
  }

  protected async validateUpdateOrder(existedOrder: any) {
    if (!existedOrder) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    if (existedOrder.status !== OrderStatus.NEW) {
      throw new BaseException(Errors.ORDER.ORDER_STATUS_NOT_ALLOW_UPDATE);
    }
  }

  protected async validateOrderItemsQuantity(quantities: number[]) {
    if (quantities.length === 0) {
      throw new BaseException(Errors.ORDER.QUANTITY_REQUIRED);
    }
  }

  protected async validateOrderItemQuantitiesInWarehouse(platformId: number, warehouseId: number, items: {
    productId: number;
    requestedQuantity: number;
  }[]) {
    const checkAvailableQuantityRequest = new CheckAvailableQuantityRequest({
      platformId,
      warehouseId,
      items,
    });

    const checkAvailableQuantity = this.warehouseGrpcClient.checkAvailableQuantity(checkAvailableQuantityRequest);

    try {
      const result = new CheckAvailableQuantityResponse(await lastValueFrom(checkAvailableQuantity));
      if (!result.isAvailable) {
        throw new BaseException(Errors.WAREHOUSE.STOCK_SHORTAGE);
      }
    } catch {
      throw new BaseException(Errors.WAREHOUSE.STOCK_SHORTAGE);
    }
  }

  async updateReturnQuantityInSellingOrderWhenUpdateSellingOrderReturn(platformId: number, sellingOrderId: number, existedSOR: any, listOrderItems: any[]) {
    await this.orderRepository.updateReturnedQuantityInOrderItems(platformId, existedSOR.orderItems.map(
      (oldData) => ({
        orderId: sellingOrderId,
        itemLineId: oldData.itemLineId,
        returnedQuantity: oldData.quantity,
      }),
    ), 'decrement');

    await this.orderRepository.updateReturnedQuantityInOrderItems(platformId, listOrderItems.map(
      (newData) => ({
        orderId: sellingOrderId,
        itemLineId: newData.itemLineId,
        returnedQuantity: newData.quantity,
      }),
    ), 'increment');
  }

  async updateConsultor(platformId: number, orderId: number, data: UpdateConsultorDto[]) {
    const existedOrder = await this.orderRepository.findByIdWithLatestPayment(platformId, orderId, true);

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
      .endOf('day'); // TODO:

    if (moment().tz(TIMEZONE_VN).isAfter(nextMonth5th)) {
      throw new BaseException(Errors.ORDER.UPDATE_CONSULTANT_EXPIRED);
    }

    const orderItems = existedOrder.orderServiceItems;
    const filteredServiceItems = data.filter((orderItem) =>
      orderItems.some((item) =>
        item.id === orderItem.id &&
        (item.consultorId == null || item.consultorId !== orderItem.consultorId)));

    const updatedOrder = await this.orderRepository.updateConsultor(platformId, filteredServiceItems);
    await this.updateOrderPaymentService.updateCashierOrConsultorReport(platformId, existedOrder.code);
    return updatedOrder;
  }
}
