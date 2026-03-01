import { Injectable, Inject, OnModuleInit } from '@nestjs/common';

import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';

import {
  ApplyPromotionsInCreateOrderRequest,
  ApplyPromotionsInCreateOrderResponse,
}
  from '@n-protos/gen/src/protos/promotion-services_pb';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ValidatePromotionService implements OnModuleInit {
  private promotionGrpcClient;

  constructor(
    @Inject('PROMOTION_GRPC_SERVICE') private readonly promotionGrpc: ClientGrpc,
  ) {
  }

  onModuleInit() {
    this.promotionGrpcClient = this.promotionGrpc.getService('PromotionServices');
  }

  async validatePromotion(
    platformId: number,
    customerId: number,
    branchId: number,
    voucherAmount: number,
    orderItems: {
      itemLineId: number;
      productId: number;
      quantity: number;
      sellingPrice: number;
      voucherAmount: number;
    }[],
    promotionIds: number[],
    voucherIds: number[],
    orderId?: number,
    oldVoucherIds?: number[],
  ) {
    const groupedOrderItems = orderItems.reduce((acc, item) => {
      const existingItem = acc.find((group) => group.productId === item.productId);
      if (existingItem) {
        existingItem.quantity += item.quantity;
      } else {
        acc.push({ ...item });
      }
      return acc;
    }, [] as typeof orderItems);

    const { promotionBenefitsForItems, promotionBenefitsForOrder } = await this.applyPromotionsInCreateOrder(
      platformId,
      customerId,
      branchId,
      groupedOrderItems,
      promotionIds,
      voucherIds,
      orderId,
      oldVoucherIds,
    );
    const orderPromotionAmount = promotionBenefitsForOrder.reduce((acc, item) => acc + item.voucher.actualDiscount, 0);

    if (orderPromotionAmount !== voucherAmount) {
      throw new BaseException(Errors.ORDER.VOUCHER_DISCOUNT_NOT_MATCH);
    }

    const itemPromotions = orderItems.map((item) => {
      const promotionBenefit = promotionBenefitsForItems.find((p) => p.productId === item.productId);

      const calculatedVoucherAmount = promotionBenefit?.promotion.discountAmount ?? 0;

            if (calculatedVoucherAmount !== (item.voucherAmount ?? 0)) {
        throw new BaseException(Errors.ORDER.VOUCHER_DISCOUNT_NOT_MATCH);
      }

      return {
        ...item,
        promotion: promotionBenefit.promotion.info.map((p) => ({
          id: p.id,
          name: p.name,
          amount: p.voucher.actualDiscount,
          type: p.type,
        })),
      };
    });

    return {
      orderPromotion: promotionBenefitsForOrder,
      itemPromotions,
    };
  }

  async applyPromotionsInCreateOrder(
    platformId: number,
    customerId: number,
    branchId: number,
    groupedOrderItems: {
      productId: number;
      quantity: number;
      sellingPrice: number;
    }[],
    promotionIds: number[],
    voucherIds: number[],
    orderId?: number,
    oldVoucherIds?: number[],
  ) {
    try {
      const applyPromotionsInCreateOrderRequest = new ApplyPromotionsInCreateOrderRequest({
        creatorUser: {
          platformId,
        },
        filter: {
          customerId,
          branchId,
          orderItems: groupedOrderItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            sellingPrice: item.sellingPrice,
          })),
          promotionIds,
          voucherIds,
          orderId,
          oldVoucherIds,
        },
      });

      const applyPromotionsInCreateOrder = this.promotionGrpcClient.applyPromotionsInCreateOrder(applyPromotionsInCreateOrderRequest);

      const result = new ApplyPromotionsInCreateOrderResponse(
        await firstValueFrom(applyPromotionsInCreateOrder),
      );

      return result;
    } catch (error) {
      throw new BaseException(Errors.ORDER.GET_LIST_ELIGIBLE_PROMOTIONS_FOR_ORDER_FAILED);
    }
  }

  async validateTotalAmountWithPromotions(data: {
    totalAmount: number,
    voucherAmount: number,
    items: {
      sellingPrice: number,
      discountRate: number,
      discountAmount: number,
      voucherAmount: number,
      quantity: number,
    }[]
  }) {
    const { items, totalAmount, voucherAmount } = data;
    const calculatedTotalAmount = items.reduce((acc, item) => {
      let amount = item.sellingPrice;
      if (item.discountRate !== 0) {
        amount -= ((item.sellingPrice * item.discountRate) / 100);
      } else if (item.discountAmount !== 0) {
        amount -= item.discountAmount;
      }

      if (item.voucherAmount) {
        amount -= item.voucherAmount;
      }

      if (amount < 0) {
        amount = 0;
      }

      return acc + (amount * item.quantity);
    }, 0);

    if (totalAmount + voucherAmount !== calculatedTotalAmount) {
      throw new BaseException(Errors.ORDER.TOTAL_AMOUNT_NOT_MATCH);
    }
  }
}
