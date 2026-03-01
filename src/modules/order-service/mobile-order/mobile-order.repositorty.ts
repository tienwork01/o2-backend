import { PAYMENT_METHODS } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { PaginationParamsDto } from '@n-dtos';
import { Injectable } from '@nestjs/common';
import { OrderStatus, OrderType } from '@prisma/client';
import { sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';

@Injectable()
export class MobileOrderRepository {
  constructor(private readonly prisma: PrismaService) { }

  async getListOrdersByVisitId(platformId: number, visitId: number, filter: PaginationParamsDto, orderType: OrderType) {
    const whereOrderStatus = orderType === OrderType.SO ? [OrderStatus.PAID, OrderStatus.EXPORTED] : [OrderStatus.REFUNDED, OrderStatus.IMPORTED];

    const limit = filter.pageSize;
    const offset = (filter.page - 1) * filter.pageSize;

    const result = await this.prisma.kysely
      .selectFrom('orderServiceOrders as orders')
      .selectAll('orders')
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('orderServiceItems as items')
            .leftJoin('orderServiceCategories as uom', 'uom.id', 'items.uomId')
            .selectAll('items')
            .select(['uom.name as uomName'])
            .whereRef('items.orderId', '=', 'orders.id')
            .where('items.isActive', '=', true),
        ).$notNull().as('items'),

        eb.selectFrom('orderServicePayments as payments')
          .innerJoin(
            'orderServiceCategories as paymentMethod',
            'paymentMethod.id',
            'payments.paymentMethodId',
          )
          .select(() =>
            sql`COALESCE(SUM(CAST(payments.amount AS INTEGER)), 0)`
              .as('amount'))
          .whereRef('payments.orderId', '=', 'orders.id')
          .where('paymentMethod.name', '=', PAYMENT_METHODS.LOYALTY_POINT)
          .as('usedLoyaltyPoint'),
      ])
      .where('orders.platformId', '=', platformId)
      .where('orders.visitId', '=', visitId)
      .where(() => sql`"orders"."status" = ANY(${whereOrderStatus}::"OrderStatus"[])`)
      .orderBy('orders.createdAt', 'desc')
      .limit(limit)
      .offset(offset)
      .execute();

    return result;
  }
}
