import { Inject, Injectable, OnModuleInit } from '@nestjs/common';

import { ProductTypeNames } from '@n-constants';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { OrderType, Prisma, PromotionType } from '@prisma/client';

import { UpdateVoucherStatusRequest } from '@n-protos/gen/src/protos/promotion-services_pb';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { UpdateOrderWithPromotionsAndBarcodesDto, UpdateOrderWithPromotionsDto } from '../dtos';
import { OrderRepository } from '../orders.repository';
import { CreateOrderService } from './create-order.service';
import { UpdateOrderPaymentService } from './update-order-payment.service';
import { UpdateOrderService } from './update-order.service';
import { ValidatePromotionService } from './validator';

@Injectable()
export class UpdateOrderWithPromotionsService extends UpdateOrderService implements OnModuleInit {
  protected promotionClient;

  constructor(
    private readonly validatePromotionService: ValidatePromotionService,
    @Inject(TransactionHost)
    protected readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject(OrderRepository)
    protected readonly orderRepository: OrderRepository,
    @Inject(UpdateOrderPaymentService)
    protected readonly updateOrderPaymentService: UpdateOrderPaymentService,
    @Inject(CreateOrderService)
    protected readonly createOrderService: CreateOrderService,
    @Inject('WAREHOUSE_GRPC_SERVICE') protected readonly warehouseGrpc: ClientGrpc,
    @Inject('PROMOTION_GRPC_SERVICE') protected readonly promotionGrpc: ClientGrpc,
  ) {
    super(orderRepository, txHost, updateOrderPaymentService, createOrderService, warehouseGrpc);
  }

  onModuleInit() {
    this.warehouseGrpcClient = this.warehouseGrpc.getService('WarehouseServices');
    this.promotionClient = this.promotionGrpc.getService('PromotionServices');
  }

  async updateOrderWithPromotionsAndBarcodes(platformId: number, id: number, orderUpdateData: UpdateOrderWithPromotionsAndBarcodesDto) {
    const { order: existedOrder } = await this.orderRepository.findById(platformId, id, true, true, true);

    const { orderItems: oldOrderItems } = existedOrder;

    const listOrderItemIds = oldOrderItems.map((item) => item.id);

    await this.validateUpdateOrder(existedOrder);

    await this.validateOrderItemsQuantity(orderUpdateData.orderItems.map((item) => item.quantity));

    const {
      orderItems,
      promotionIds,
      voucherIds,
      voucherAmount,
      ...rest
    } = orderUpdateData;

    let listOrderItems = orderItems.map((item) => ({
      ...item,
      platformId,
      priceAfterDiscount: Math.max(0, item.sellingPrice - (((item?.discountRate ?? 0) / 100) * (item.sellingPrice ?? 0) + (item?.discountAmount ?? 0) + (item?.voucherAmount ?? 0))),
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
      await this.validatePromotionService.validateTotalAmountWithPromotions({
        totalAmount: rest.totalAmount,
        voucherAmount: voucherAmount ?? 0,
        items: listOrderItems.map((item) => ({
          sellingPrice: item.sellingPrice,
          discountRate: item.discountRate,
          discountAmount: item.discountAmount,
          voucherAmount: item?.voucherAmount,
          quantity: item.quantity,
        })),
      });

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

    let itemPromotions: Awaited<ReturnType<typeof this.validatePromotionService.validatePromotion>>['itemPromotions'] = [];

    let orderPromotion: Awaited<ReturnType<typeof this.validatePromotionService.validatePromotion>>['orderPromotion'] = [];

    // get old order promotions
    const oldOrderPromotions = await this.orderRepository.getOrderPromotions(platformId, id);

    if (promotionIds?.length > 0 || voucherIds?.length > 0) {
      const { orderPromotion: orderPromotionsResult, itemPromotions: itemPromotionsResult } = await this.validatePromotionService.validatePromotion(
        platformId,
        existedOrder.customerId,
        existedOrder.branchId,
        voucherAmount,
        orderItems.map((item) => ({
          itemLineId: item.itemLineId,
          productId: item.productId,
          quantity: item.quantity,
          sellingPrice: item.sellingPrice,
          voucherAmount: item.voucherAmount,
        })),
        promotionIds,
        voucherIds,
        id,
        oldOrderPromotions.map((promotion) => promotion.voucherId).filter(Boolean),
      );

      // Giới hạn promotion amount dựa trên giá trị còn lại của sản phẩm
      itemPromotions = itemPromotionsResult?.map((itemPromotion) => {
        const item = listOrderItems.find((i) => i.itemLineId === itemPromotion.itemLineId);
        if (!item) return itemPromotion;

        // Tính giá trị còn lại sau khi trừ discountRate và discountAmount (chưa trừ voucherAmount)
        const remainingValue = Math.max(0, item.sellingPrice - (((item?.discountRate ?? 0) / 100) * (item.sellingPrice ?? 0) + (item?.discountAmount ?? 0)));

        // Tính tổng promotion amount hiện tại
        const totalPromotionAmount = itemPromotion.promotion.reduce((sum, p) => sum + p.amount, 0);

        // Nếu tổng promotion amount vượt quá giá trị còn lại, điều chỉnh lại
        if (totalPromotionAmount > remainingValue) {
          const ratio = remainingValue / totalPromotionAmount;
          return {
            ...itemPromotion,
            promotion: itemPromotion.promotion.map((p) => ({
              ...p,
              amount: p.amount * ratio,
            })),
          };
        }

        return itemPromotion;
      }) ?? [];

      orderPromotion = orderPromotionsResult ?? [];
    }

    const loyaltyPoint = await this.updateOrderPaymentService.getCalculatedLoyaltyPoints(platformId, listOrderItems, existedOrder.customerTierId);

    return this.txHost.withTransaction(async () => {
      await this.orderRepository.deleteOrderBarcodes(platformId, listOrderItemIds);

      // delete old order promotions
      await this.orderRepository.deleteOrderPromotions(platformId, id);

      // activate vouchers converted from loyalty points again
      const reactivatedVoucherIds = oldOrderPromotions.filter((promotion) => promotion.promotionType === PromotionType.CONVERTED_FROM_LOYALTY_POINTS)
        .map((promotion) => promotion.voucherId);
      if (reactivatedVoucherIds.length > 0) {
        await this.updateVoucherStatus(platformId, reactivatedVoucherIds, true);
      }

      const result = await this.orderRepository.updateOrder(
        platformId,
        id,
        {
          ...rest,
          voucherAmount,
          loyaltyPoint,
        },
        listOrderItems.map((item) => ({
          ...item,
          itemBarcodes: undefined,
          voucherInfo: itemPromotions.find((promotion) => promotion.itemLineId === item.itemLineId)?.promotion,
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

      if (existedOrder.orderType === OrderType.SO) {
        // Create Order Promotion
        if (itemPromotions?.length > 0) {
          // Group promotions by promotionId and sum amounts
          const promotionMap = new Map();

          itemPromotions.forEach((itemPromotion) => {
            itemPromotion.promotion.forEach((promotion) => {
              const key = promotion.id;
              if (promotionMap.has(key)) {
                promotionMap.get(key).amount += promotion.amount * itemPromotion.quantity;
              } else {
                promotionMap.set(key, {
                  id: promotion.id,
                  type: promotion.type,
                  amount: promotion.amount * itemPromotion.quantity,
                });
              }
            });
          });

          await this.orderRepository.createOrderPromotions(Array.from(promotionMap.values()).map((promotion) => ({
            platformId,
            orderId: id,
            promotionId: promotion.id,
            promotionType: promotion.type,
            amount: promotion.amount,
          })));
        }

        if (orderPromotion?.length > 0) {
          await this.orderRepository.createOrderPromotions(orderPromotion.map((promotion) => ({
            platformId,
            orderId: id,
            promotionId: promotion.id,
            promotionType: promotion.type as PromotionType,
            amount: promotion.voucher.actualDiscount,
            voucherId: promotion.voucher.voucherId,
            voucherCode: promotion.voucher.voucherCode,
          })));

          // inactivate vouchers converted from loyalty points
          const inactivatedVoucherIds = orderPromotion.filter((promotion) => promotion.type === PromotionType.CONVERTED_FROM_LOYALTY_POINTS)
            .map((promotion) => promotion.voucher.voucherId);
          if (inactivatedVoucherIds.length > 0) {
            await this.updateVoucherStatus(platformId, inactivatedVoucherIds, false);
          }
        }
      } else if (existedOrder.orderType === OrderType.SOR) {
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

  async updateOrderWithPromotions(platformId: number, id: number, orderUpdateData: UpdateOrderWithPromotionsDto) {
    const { order: existedOrder } = await this.orderRepository.findById(platformId, id, true, true, true);

    await this.validateUpdateOrder(existedOrder);

    await this.validateOrderItemsQuantity(orderUpdateData.orderItems.map((item) => item.quantity));

    const {
      orderItems,
      promotionIds,
      voucherAmount,
      voucherIds,
      ...rest
    } = orderUpdateData;

    let listOrderItems = orderItems.map((item) => ({
      ...item,
      priceAfterDiscount: Math.max(0, item.sellingPrice - (((item?.discountRate ?? 0) / 100) * (item.sellingPrice ?? 0) + (item?.discountAmount ?? 0) + (item?.voucherAmount ?? 0))),
      platformId,
    }));

    if (existedOrder.orderType === OrderType.SO && existedOrder.referenceCode) {
      listOrderItems = await this.createOrderService.populateComboServiceComponentsFromPrescription(platformId, listOrderItems, existedOrder.referenceCode);
    }

    let itemPromotions: Awaited<ReturnType<typeof this.validatePromotionService.validatePromotion>>['itemPromotions'] = [];
    let orderPromotion: Awaited<ReturnType<typeof this.validatePromotionService.validatePromotion>>['orderPromotion'] = [];

    if (existedOrder.orderType === OrderType.SO) {
      await this.validatePromotionService.validateTotalAmountWithPromotions({
        totalAmount: rest.totalAmount,
        voucherAmount: voucherAmount ?? 0,
        items: listOrderItems.map((item) => ({
          sellingPrice: item.sellingPrice,
          discountRate: item.discountRate,
          discountAmount: item.discountAmount,
          voucherAmount: item?.voucherAmount,
          quantity: item.quantity,
        })),
      });
    }

    // get old order promotions
    const oldOrderPromotions = await this.orderRepository.getOrderPromotions(platformId, id);

    if (promotionIds?.length > 0 || voucherIds?.length > 0) {
      const { orderPromotion: orderPromotionsResult, itemPromotions: itemPromotionsResult } = await this.validatePromotionService.validatePromotion(
        platformId,
        existedOrder.customerId,
        existedOrder.branchId,
        voucherAmount,
        orderUpdateData.orderItems.map((item) => ({
          itemLineId: item.itemLineId,
          productId: item.productId,
          quantity: item.quantity,
          sellingPrice: item.sellingPrice,
          voucherAmount: item.voucherAmount,
        })),
        promotionIds,
        voucherIds,
        id,
        oldOrderPromotions.map((promotion) => promotion.voucherId).filter(Boolean),
      );

      // Giới hạn promotion amount dựa trên giá trị còn lại của sản phẩm
      itemPromotions = itemPromotionsResult?.map((itemPromotion) => {
        const item = listOrderItems.find((i) => i.itemLineId === itemPromotion.itemLineId);
        if (!item) return itemPromotion;

        // Tính giá trị còn lại sau khi trừ discountRate và discountAmount (chưa trừ voucherAmount)
        const remainingValue = Math.max(0, item.sellingPrice - (((item?.discountRate ?? 0) / 100) * (item.sellingPrice ?? 0) + (item?.discountAmount ?? 0)));

        // Tính tổng promotion amount hiện tại
        const totalPromotionAmount = itemPromotion.promotion.reduce((sum, p) => sum + p.amount, 0);

        // Nếu tổng promotion amount vượt quá giá trị còn lại, điều chỉnh lại
        if (totalPromotionAmount > remainingValue) {
          const ratio = remainingValue / totalPromotionAmount;
          return {
            ...itemPromotion,
            promotion: itemPromotion.promotion.map((p) => ({
              ...p,
              amount: p.amount * ratio,
            })),
          };
        }

        return itemPromotion;
      }) ?? [];

      orderPromotion = orderPromotionsResult ?? [];
    }

    let sellingOrder;
    if (existedOrder.orderType === OrderType.SOR) {
      sellingOrder = await this.orderRepository.findByCode(platformId, existedOrder.referenceCode);
    }

    const loyaltyPoint = await this.updateOrderPaymentService.getCalculatedLoyaltyPoints(platformId, listOrderItems, existedOrder.customerTierId);

    return this.txHost.withTransaction(async () => {
      // delete old order promotions
      await this.orderRepository.deleteOrderPromotions(platformId, id);

      // activate vouchers converted from loyalty points again
      const reactivatedVoucherIds = oldOrderPromotions.filter((promotion) => promotion.promotionType === PromotionType.CONVERTED_FROM_LOYALTY_POINTS)
        .map((promotion) => promotion.voucherId);
      if (reactivatedVoucherIds.length > 0) {
        await this.updateVoucherStatus(platformId, reactivatedVoucherIds, true);
      }

      const updatedOrder = await this.orderRepository.updateOrder(
        platformId,
        id,
        {
          ...rest,
          loyaltyPoint,
          voucherAmount,
        },
        listOrderItems.map((item) => ({
          ...item,
          voucherInfo: itemPromotions.find((promotion) => promotion.itemLineId === item.itemLineId)?.promotion,
          components: existedOrder.orderType === OrderType.SO ? item.components as unknown as Prisma.InputJsonObject : Prisma.JsonNull,
        })),
      );

      if (existedOrder.orderType === OrderType.SO) {
        // Create Order Promotionx
        if (itemPromotions?.length > 0) {
          // Group promotions by promotionId and sum amounts
          const promotionMap = new Map();

          itemPromotions.forEach((itemPromotion) => {
            itemPromotion.promotion.forEach((promotion) => {
              const key = promotion.id;
              if (promotionMap.has(key)) {
                promotionMap.get(key).amount += promotion.amount * itemPromotion.quantity;
              } else {
                promotionMap.set(key, {
                  id: promotion.id,
                  type: promotion.type,
                  amount: promotion.amount * itemPromotion.quantity,
                });
              }
            });
          });

          await this.orderRepository.createOrderPromotions(Array.from(promotionMap.values()).map((promotion) => ({
            platformId,
            orderId: id,
            promotionId: promotion.id,
            promotionType: promotion.type,
            amount: promotion.amount,
          })));
        }

        if (orderPromotion?.length > 0) {
          await this.orderRepository.createOrderPromotions(orderPromotion.map((promotion) => ({
            platformId,
            orderId: id,
            promotionId: promotion.id,
            promotionType: promotion.type as PromotionType,
            amount: promotion.voucher.actualDiscount,
            voucherId: promotion.voucher.voucherId,
            voucherCode: promotion.voucher.voucherCode,
          })));

          // inactivate vouchers converted from loyalty points
          const inactivatedVoucherIds = orderPromotion.filter((promotion) => promotion.type === PromotionType.CONVERTED_FROM_LOYALTY_POINTS)
            .map((promotion) => promotion.voucher.voucherId);
          if (inactivatedVoucherIds.length > 0) {
            await this.updateVoucherStatus(platformId, inactivatedVoucherIds, false);
          }
        }
      } else if (existedOrder.orderType === OrderType.SOR) {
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

  private async updateVoucherStatus(platformId: number, voucherIds: number[], status: boolean) {
    const updateVoucherStatusRequest = new UpdateVoucherStatusRequest({
      platformId,
      voucherIds,
      status,
    });

    await firstValueFrom(this.promotionClient.updateVoucherStatus(updateVoucherStatusRequest));
  }
}
