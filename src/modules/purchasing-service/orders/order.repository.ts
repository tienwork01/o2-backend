import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { updateMultiLineQuantity, updateMultiLineValues } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import {
  Prisma, PurchasingOrderStatus, PurchasingOrderType,
} from '@prisma/client';
import { sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { CreateOrderItemParams } from './dtos/create-order.dto';
import { FilterPurchasingOrderDto } from './dtos/filter-purchasing-order.dto';

@Injectable()
export class OrderRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  queryFilter(platformId: number, filter: FilterPurchasingOrderDto) {
    return this.prismaService.kysely
      .selectFrom('purchasingServiceOrders as orders')
      .where('orders.platformId', '=', platformId)
      .leftJoin('purchasingServiceSuppliers as suppliers', 'orders.supplierId', 'suppliers.id')
      .leftJoin('purchasingServiceCategories as categories', 'orders.warehouseId', 'categories.id')
      .where(() => sql`"orders"."orderType"::text = ${filter.orderType ?? PurchasingOrderType.PO}::text`)
      .$if(!!filter.supplierIds, (qb) => qb.where('orders.supplierId', 'in', filter.supplierIds))
      .$if(!!filter.createdFrom, (qb) => qb.where('orders.createdAt', '>=', filter.createdFrom))
      .$if(!!filter.createdTo, (qb) => qb.where('orders.createdAt', '<=', filter.createdTo))
      .$if(!!filter.creatorIds, (qb) => qb.where('orders.creatorId', 'in', filter.creatorIds))
      .$if(!!filter.warehouseIds, (qb) => qb.where('orders.warehouseId', 'in', filter.warehouseIds))
      .$if(!!filter.statuses?.length, (qb) => qb.where(sql`CAST(orders.status AS TEXT)`, 'in', filter.statuses))
      .$if(!!filter.skus?.length, (qb) => qb
        .where((eb) => eb.exists(
          eb.selectFrom('purchasingServiceOrderItems as items')
            .where('items.orderId', '=', eb.ref('orders.id'))
            .where('items.sku', 'in', filter.skus)
            .where('items.quantity', '>', 0),
        )))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          ...(filter.orderType === 'POR' ? [
            eb('orders.referenceName', 'ilike', `%${filter.search}%`),
            eb('orders.referenceCode', 'ilike', `%${filter.search}%`),
            eb('orders.name', 'ilike', `%${filter.search}%`),
            eb('orders.code', 'ilike', `%${filter.search}%`),
          ] : [
            eb('orders.name', 'ilike', `%${filter.search}%`),
            eb('orders.code', 'ilike', `%${filter.search}%`),
          ]),
        ])));
  }

  async findAll(platformId: number, filter: FilterPurchasingOrderDto) {
    return this.queryFilter(platformId, filter)
      .selectAll('orders')
      .select([
        'suppliers.name as supplierName',
        'suppliers.id as supplierId',
        'categories.name as warehouseName',
        'categories.id as warehouseId',
        'categories.color as warehouseColor',
        sql`CAST("orders"."total_amount" AS TEXT)`.as('totalAmount'),
        sql`("orders"."created_at" AT TIME ZONE 'UTC') AT TIME ZONE ${TIMEZONE_VN}`.as('createdAt'),
      ])
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))

      .orderBy('orders.createdAt', 'desc')
      .orderBy('orders.code', 'asc')
      .execute();
  }

  async count(platformId: number, filter: FilterPurchasingOrderDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('orders.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findById(platformId: number, id: number) {
    return this.prismaService.kysely
      .selectFrom('purchasingServiceOrders as orders')
      .leftJoin('purchasingServiceSuppliers as suppliers', 'orders.supplierId', 'suppliers.id')
      .leftJoin('purchasingServiceCategories as warehouses', 'orders.warehouseId', 'warehouses.id')
      .selectAll('orders')
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('purchasingServiceOrderItems as orderItems')
            .leftJoin('purchasingServiceCategories as uoms', 'orderItems.uomId', 'uoms.id')
            .select([
              sql<number>`${sql`order_items.actual_price`} / (1 + order_items.vat_rate)`.as('actualPriceBeforeVat'),
              sql<number>`${sql`(order_items.actual_price * (100 - order_items.discount_rate) / 100 - order_items.discount_amount)`} * order_items.quantity`.as('totalPrice'),
              'uoms.name as uomName',
              'uoms.id as uomId',
            ])
            .whereRef('orderItems.orderId', '=', 'orders.id')
            .where('orderItems.isActive', '=', true)
            .selectAll('orderItems'),
        ).as('items'),
        'suppliers.id as supplierId',
        'suppliers.name as supplierName',
        'suppliers.taxCode as supplierTaxCode',
        'suppliers.address as supplierAddress',
        'suppliers.contactName as supplierContactName',
        'suppliers.contactPhone as supplierContactPhone',
        'suppliers.contactEmail as supplierContactEmail',
        'warehouses.name as warehouseName',
        'warehouses.id as warehouseId',
      ])
      .where('orders.platformId', '=', platformId)
      .where('orders.id', '=', id)
      .executeTakeFirstOrThrow();
  }

  async getDetailsByCode(platformId: number, code: string) {
    return this.prismaService.kysely
      .selectFrom('purchasingServiceOrders as orders')
      .leftJoin('purchasingServiceSuppliers as suppliers', 'orders.supplierId', 'suppliers.id')
      .leftJoin('purchasingServiceCategories as warehouses', 'orders.warehouseId', 'warehouses.id')
      .selectAll('orders')
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('purchasingServiceOrderItems as orderItems')
            .leftJoin('purchasingServiceCategories as uoms', 'orderItems.uomId', 'uoms.id')
            .selectAll('orderItems')
            .select([
              sql<number>`${sql`order_items.actual_price`} / (1 + order_items.vat_rate)`.as('actualPriceBeforeVat'),
              sql<number>`${sql`(order_items.actual_price * (100 - order_items.discount_rate) / 100 - order_items.discount_amount)`} * order_items.quantity`.as('totalPrice'),
              'uoms.name as uomName',
              'uoms.id as uomId',
            ])
            .whereRef('orderItems.orderId', '=', 'orders.id')
            .where('orderItems.isActive', '=', true)
            .selectAll('orderItems'),
        ).as('items'),
        'suppliers.name as supplierName',
        'suppliers.id as supplierId',
        'warehouses.name as warehouseName',
        'warehouses.id as warehouseId',
        sql`CAST("orders"."total_amount" AS TEXT)`.as('totalAmount'),
      ])
      .where('orders.platformId', '=', platformId)
      .where('orders.code', '=', code)
      .executeTakeFirstOrThrow();
  }

  async updateOrder(
    platformId: number,
    id: number,
    updatedOrder: Prisma.PurchasingServiceOrderUncheckedUpdateInput,
    updatedOrderItems: Prisma.PurchasingServiceOrderItemCreateManyOrderInput[],
  ) {
    return this.txHost.withTransaction(async () => {
      await this.txHost.tx.purchasingServiceOrderItem.deleteMany({
        where: {
          orderId: id,
        },
      });
      return this.txHost.tx.purchasingServiceOrder.update({
        where: { id, platformId },
        data: {
          ...updatedOrder,
          items: {
            createMany: {
              data: updatedOrderItems,
            },
          },
        },
        include: {
          items: true,
        },
      });
    });
  }

  async findByCode(platformId: number, code: string, include?: Prisma.PurchasingServiceOrderInclude) {
    return this.prismaService.purchasingServiceOrder.findFirst({
      where: {
        code,
        platformId,
      },
      include,
    });
  }

  async getById(platformId: number, id: number, include?: Prisma.PurchasingServiceOrderInclude) {
    return this.prismaService.purchasingServiceOrder.findFirst({
      where: { id, platformId },
      include,
    });
  }

  async create(
    order: Prisma.PurchasingServiceOrderUncheckedCreateInput,
    items: CreateOrderItemParams[],
  ) {
    return this.prismaService.$transaction(async (tx) => {
      const createdOrder = await tx.purchasingServiceOrder.create({
        data: {
          ...order,
          items: {
            createMany: {
              data: items,
            },
          },
        },
      });

      const subfix = createdOrder?.id.toString(36).toUpperCase().padStart(2, '0').slice(-2);

      const updatedOrder = await tx.purchasingServiceOrder.update({
        where: { id: createdOrder.id },
        data: { code: createdOrder.code + subfix },
      });

      return {
        ...createdOrder,
        code: updatedOrder.code,
      };
    });
  }

  async createAndReturnItems(
    order: Prisma.PurchasingServiceOrderUncheckedCreateInput,
    items: CreateOrderItemParams[],
  ) {
    return this.prismaService.$transaction(async (tx) => {
      const createdOrder = await tx.purchasingServiceOrder.create({
        data: {
          ...order,
          items: {
            createMany: {
              data: items,
            },
          },
        },
        include: {
          items: true,
        },
      });

      const subfix = createdOrder?.id.toString(36).toUpperCase().padStart(2, '0').slice(-2);

      const updatedOrder = await tx.purchasingServiceOrder.update({
        where: { id: createdOrder.id },
        data: { code: createdOrder.code + subfix },
      });

      return {
        ...createdOrder,
        code: updatedOrder.code,
      };
    });
  }

  async export(platformId: number, filter: FilterPurchasingOrderDto, limit: number, offset: number) {
    return this.queryFilter(platformId, filter)
      .leftJoin('purchasingServiceOrderItems as orderItems', 'orders.id', 'orderItems.orderId')
      .$if(filter.orderType === PurchasingOrderType.POR, (qb) =>
        qb.leftJoin('purchasingServiceOrders as poOrders', 'orders.referenceCode', 'poOrders.code')
          .leftJoin('purchasingServiceOrderItems as poItems', (join) => join
            .onRef('poOrders.id', '=', 'poItems.orderId')
            .onRef('poItems.productId', '=', 'orderItems.productId'))
          .select([
            'poItems.quantity as quantityPurchased',
          ]))
      .selectAll('orders')
      .selectAll('orderItems')
      .select([
        'suppliers.name as supplierName',
        'suppliers.id as supplierId',
        'categories.name as warehouseName',
        'categories.id as warehouseId',
        'categories.color as warehouseColor',
        sql<string>`orders.total_amount::text`.as('totalAmount'),
      ])
      .limit(limit)
      .offset(offset)
      .orderBy('orders.createdAt', 'desc')
      .orderBy('orders.code', 'asc')
      .orderBy('orderItems.itemLineId', 'asc')
      .execute();
  }

  async findOrderItemsWithNewPrices(platformId: number, orderId: number) {
    return this.prismaService.kysely
      .selectFrom('purchasingServiceOrders as orders')
      .leftJoin('purchasingServiceOrderItems as orderItems', 'orders.id', 'orderItems.orderId')
      .leftJoin(
        'purchasingServicePrices as prices',
        (join) => join
          .onRef('prices.productId', '=', 'orderItems.productId')
          .onRef('prices.supplierId', '=', 'orders.supplierId')
          .on('prices.isActive', '=', true)
          .on(sql`${sql`CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh'`} >= prices.start`)
          .on(sql`${sql`CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh'`} <= COALESCE(prices.end, 'infinity'::timestamp)`),
      )
      .where('orders.platformId', '=', platformId)
      .where('orders.id', '=', orderId)
      .where('orderItems.isActive', '=', true)
      .select([
        'orderItems.id as orderItemId',
        'prices.vatId as newVatId',
        'prices.vatName as newVatName',
        'prices.vatRate as newVatRate',
        'prices.price as newPrice',
      ])
      .execute();
  }

  async updateOrderItemNewPrice(data: {
    orderItemId: number;
    newPrice: number;
    newVatId: number;
    newVatName: string;
    newVatRate: number;
  }[]) {
    await updateMultiLineValues(
      this.prismaService,
      'purchasing_service_order_items',
      ['selling_price', 'vat_id', 'vat_name', 'vat_rate'],
      ['id'],
      data.map((item) => [item.orderItemId, item.newPrice, item.newVatId, item.newVatName, item.newVatRate]),
    );
  }

  async deactivateOrderItems(platformId: number, orderItemIds: number[]) {
    await this.prismaService.purchasingServiceOrderItem.updateMany({
      where: {
        id: { in: orderItemIds },
      },
      data: {
        isActive: false,
      },
    });
  }

  async updateOrderStatus(platformId: number, id: number, status: PurchasingOrderStatus) {
    await this.prismaService.purchasingServiceOrder.update({
      where: { id, platformId },
      data: { status },
    });
  }

  async updateReturnedQuantityInOrderItems(platformId: number, items: {
    orderId: number;
    itemLineId: number;
    returnedQuantity: number;
  }[], operation: 'increment' | 'decrement') {
    await updateMultiLineQuantity<
    [platform_id: number, order_id: number, item_line_id: number, returned_quantity: number]
    >(
      this.txHost.tx,
      'purchasing_service_order_items',
      'returned_quantity',
      ['platform_id', 'order_id', 'item_line_id'],
      operation === 'increment' ? '+' : '-',
      items.map((data) => ([
        platformId,
        data.orderId,
        data.itemLineId,
        data.returnedQuantity,
      ])),
    );
  }

  async updateOrderItems(
    id: number,
    updatedOrderItems: Prisma.PurchasingServiceOrderItemCreateManyOrderInput[],
  ) {
    await this.txHost.tx.purchasingServiceOrderItem.deleteMany({
      where: {
        orderId: id,
      },
    });
    return this.txHost.tx.purchasingServiceOrderItem.createMany({
      data: updatedOrderItems.map((item) => ({
        ...item,
        orderId: id,
      })),
    });
  }

  async updateOrderSendDate(platformId: number, id: number, sendDate: Date) {
    await this.prismaService.purchasingServiceOrder.update({
      where: { id, platformId },
      data: { sendDate },
    });
  }

  async findMany(args: Prisma.PurchasingServiceOrderFindManyArgs) {
    return this.prismaService.purchasingServiceOrder.findMany(args);
  }

  async updateOrderItem(args: Prisma.PurchasingServiceOrderItemUpdateArgs) {
    return this.prismaService.purchasingServiceOrderItem.update(args);
  }
}
