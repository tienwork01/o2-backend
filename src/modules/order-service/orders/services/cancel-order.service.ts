import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { OrderStatus, OrderType, PromotionType } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { OrderRepository } from '../orders.repository';
import { CreateOrderWithPromotionsService } from './create-order-with-promotions.service';

@Injectable()
export class CancelOrderService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly createOrderWithPromotionsService: CreateOrderWithPromotionsService,
  ) {}

  async cancelOrder(platformId: number, id: number) {
    const { order: existedOrder } = await this.orderRepository.findById(platformId, id, false, false, true);

    if (!existedOrder) {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    if (existedOrder.status !== OrderStatus.NEW) {
      throw new BaseException(Errors.ORDER.ORDER_STATUS_NOT_ALLOW_CANCEL);
    }

    return this.txHost.withTransaction(async () => {
      if (existedOrder.orderType === OrderType.SOR) {
        await this.orderRepository.updateReturnQuantityInOrderItemsWhenCancelReturnOrder(platformId, id);
      }

      if (existedOrder.orderPromotions?.length > 0) {
        const vouchersConvertedFromLoyaltyPoints = existedOrder.orderPromotions.filter((promotion) => promotion.promotionType === PromotionType.CONVERTED_FROM_LOYALTY_POINTS)
          .map((promotion) => promotion.voucherId);

        await this.createOrderWithPromotionsService.updateVoucherStatus(platformId, vouchersConvertedFromLoyaltyPoints, true);
      }

      await this.orderRepository.cancelOrder(platformId, id);
    });
  }
}
