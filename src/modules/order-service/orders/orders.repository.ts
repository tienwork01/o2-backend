import { Injectable } from '@nestjs/common';
import { Prisma, ProductGroup, PromotionType } from '@prisma/client';
import { OrderByDirectionExpression, sql } from 'kysely';
import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres';
import moment from 'moment-timezone';

import { SortOrder } from '@n-constants';
import { OrderStatus, OrderType } from '@n-database/kysely/enums';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { GetUserDto } from '@n-dtos';
import { updateMultiLineQuantity } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { CreateOrderPaymentDto, FilterOrderDto, UpdateCashierParams } from './dtos';
import { UpdateConsultorDto } from './dtos/update-consultor.dto';

type CreateOrderPaymentRepoDto = CreateOrderPaymentDto & {
  platformId: number;
};

type PaginationParams = {
  page?: number;
  pageSize?: number;
  promotionType?: PromotionType;
}

@Injectable()
export class OrderRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly prismaReportService: PrismaReportService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  private timezone = 'Asia/Bangkok';

  private getStatusEnums(statuses: string[]): OrderStatus[] {
    return statuses.map((status) => {
      switch (status) {
        case 'NEW':
          return OrderStatus.NEW;
        case 'PAID':
          return OrderStatus.PAID;
        case 'REFUNDED':
          return OrderStatus.REFUNDED;
        case 'IMPORTED':
          return OrderStatus.IMPORTED;
        case 'EXPORTED':
          return OrderStatus.EXPORTED;
        case 'CANCELED':
          return OrderStatus.CANCELED;
        default:
          return undefined;
      }
    });
  }

  private queryFilter(platformId: number, filter: FilterOrderDto, isExport: boolean = false) {
    const orderTypeEnum = filter.orderType === 'SO' ? OrderType.SO : filter.orderType || undefined;

    const orderStatusEnums: OrderStatus[] | undefined = filter.status
      ? this.getStatusEnums(filter.status)
      : undefined;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    return (
      prisma.kysely
        .selectFrom('orderServiceOrders as orders')
        .leftJoin('orderServiceCategories as branches', 'branches.id', 'orders.branchId')
        .leftJoin('orderServiceCategories as warehouses', 'warehouses.id', 'orders.warehouseId')
        .where('orders.platformId', '=', platformId)
        .where('orders.isActive', '=', true)
        // Filter by orderType
        .$if(!!orderTypeEnum, (qb) => qb.where(() => sql`"orders"."order_type" = ${orderTypeEnum}::"OrderType"`))
        // Filter by customerId
        .$if(!!filter.customerId, (qb) => qb.where('orders.customerId', '=', filter.customerId))
        // Filter by branchIds
        .$if(!!filter.branchIds, (qb) => qb.where('orders.branchId', 'in', filter.branchIds))
        // Filter by warehouseIds
        .$if(!!filter.warehouseIds, (qb) =>
          qb.where('orders.warehouseId', 'in', filter.warehouseIds))
        // Filter by status
        .$if(!!orderStatusEnums && orderStatusEnums.length > 0, (qb) =>
          qb.where(() => sql`"orders"."status" = ANY(${orderStatusEnums}::"OrderStatus"[])`))
        // Filter by name or sku
        .$if(!!filter.search, (qb) =>
          qb.$if(orderTypeEnum === 'SOR', (subqb) =>
            subqb.where((eb) =>
              eb.or([
                eb('orders.referenceCode', 'ilike', `%${filter.search}%`),
                eb('orders.code', 'ilike', `%${filter.search}%`),
                eb('orders.customerName', 'ilike', `%${filter.search}%`),
                eb('orders.customerPhone', 'ilike', `%${filter.search}%`),
                ...(!Number.isNaN(Number(filter.search)) ? [eb('orders.customerId', '=', Number(filter.search))] : []),
              ])))
            .$if(!!filter.search && orderTypeEnum === 'SO', (subqb) =>
              subqb.where((eb) =>
                eb.or([
                  eb('orders.referenceCode', 'ilike', `%${filter.search}%`),
                  eb('orders.code', 'ilike', `%${filter.search}%`),
                  eb('orders.customerName', 'ilike', `%${filter.search}%`),
                  eb('orders.customerPhone', 'ilike', `%${filter.search}%`),
                  ...(!Number.isNaN(Number(filter.search)) ? [eb('orders.customerId', '=', Number(filter.search))] : []),
                ]))))
        // Filter by createdAt
        .$if(!!filter.from, (qb) => qb.where('orders.createdAt', '>=', filter.from))
        .$if(!!filter.to, (qb) => qb.where('orders.createdAt', '<=', filter.to))
    );
  }

  async findAll(platformId: number, filter: FilterOrderDto) {
    return this.queryFilter(platformId, filter)
      .selectAll('orders')
      .select((eb) =>
        eb.exists(
          eb.selectFrom('orderServicePromotions as promotions')
            .whereRef('promotions.orderId', '=', 'orders.id')
            .select('promotions.id'),
        ).as('hasPromotion'))
      .select([
        'branches.name as branchName',
        'branches.color as branchColor',
        'warehouses.name as warehouseName',
        'warehouses.color as warehouseColor',
      ])
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      // Sort
      .$if(filter.sortBy === 'code' && !!filter.sortDirection, (qb) =>
        qb.orderBy('code', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'createdAt' && !!filter.sortDirection, (qb) =>
        qb.orderBy('createdAt', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'status' && !!filter.sortDirection, (qb) =>
        qb.orderBy('status', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'branch' && !!filter.sortDirection, (qb) =>
        qb.orderBy('branchName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'referenceCode' && !!filter.sortDirection, (qb) =>
        qb.orderBy('referenceCode', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'warehouse' && !!filter.sortDirection, (qb) =>
        qb.orderBy('warehouseName', filter.sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  async count(platformId: number, filter: FilterOrderDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<number>('orders.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async export(platformId: number, filter: FilterOrderDto, limit, offset) {
    return this.queryFilter(platformId, filter, true)
      .selectAll('orders')
      .select((eb) => [
        'branches.name as branchName',
        'warehouses.name as warehouseName',
        jsonArrayFrom(
          eb.selectFrom('orderServiceItems as items')
            .leftJoin('orderServiceCategories as uoms', 'items.uomId', 'uoms.id')
            .select(({ ref }) => [
              'items.id',
              'items.productName as name',
              'uoms.name as uomName',
              'items.sku',
              'items.quantity',
              'items.originalPrice',
              'items.sellingPrice',
              'items.priceAfterDiscount as finalSellingPrice',
              sql<number>`(${ref('items.sellingPrice')} - ${ref('items.priceAfterDiscount')})`.as('totalDiscount'),
              sql<number>`(${ref('items.priceAfterDiscount')} * ${ref('quantity')})`.as('totalPrice'),
            ])
            .whereRef('orders.id', '=', 'items.orderId'),
        ).$notNull().as('items'),
      ])
      .select(({ ref }) => [
        sql<string>`CONCAT(LEFT(${ref('orders.customerPhone')}, 3), '****', RIGHT(${ref('orders.customerPhone')}, 3))`
          .as('customerPhone'),
      ])
      .orderBy('orders.createdAt', 'desc')
      .groupBy(['orders.id', 'branchName', 'warehouseName'])
      .offset(offset)
      .limit(limit)
      .execute();
  }

  async findById(
    platformId: number,
    id: number,
    getCategories: boolean = false,
    getOrderItems: boolean = false,
    getOrderPromotions = false,
    getOrderPayments = false,
    getOrderBarcodes: boolean = false,
    includeReferenceOrder = false,
    getPrescription = false,
  ) {
    const result = await this.prismaService.kysely
      .selectFrom('orderServiceOrders as orders')
      .selectAll('orders')
      .$if(!!getCategories, (qb) => qb.leftJoin('orderServiceCategories as branches', 'branches.id', 'orders.branchId')
        .leftJoin('orderServiceCategories as warehouses', 'warehouses.id', 'orders.warehouseId')
        .leftJoin('orderServiceCategories as stockZones', 'stockZones.id', 'orders.stockZoneId')
        .leftJoin('orderServiceCategories as orderChannels', 'orderChannels.id', 'orders.orderChannelId')
        .select([
          'branches.name as branchName',
          'branches.color as branchColor',
          'warehouses.name as warehouseName',
          'warehouses.color as warehouseColor',
          'stockZones.name as stockZoneName',
          'stockZones.color as stockZoneColor',
          'orderChannels.name as orderChannelName',
          'orderChannels.color as orderChannelColor',
        ])
        .leftJoin('orderServiceCategories as customerGroups', 'customerGroups.id', 'orders.customerGroupId')
        .select([
          'customerGroups.name as customerGroupName',
          'customerGroups.color as customerGroupColor',
        ]))
      .$if(!!getOrderItems, (qb) => qb.select((eb) => jsonArrayFrom(
        eb.selectFrom('orderServiceItems')
          .selectAll('orderServiceItems')
          .leftJoin('orderServiceCategories as uoms', 'uoms.id', 'orderServiceItems.uomId')
          .select([
            'uoms.name as uomName',
          ])
          .select((subqb) => [jsonObjectFrom(
            subqb.selectFrom('warehouseServiceProductStocks as productStocks')
              .whereRef('productStocks.productId', '=', 'orderServiceItems.productId')
              .whereRef('productStocks.warehouseId', '=', 'orders.warehouseId')
              .selectAll('productStocks'),
          ).as('productStock')])
          .$if(!!getOrderBarcodes, (subqb) => subqb.select((subeb) => jsonArrayFrom(
            subeb.selectFrom('orderServiceBarcodes')
              .leftJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'orderServiceBarcodes.barcodeId')
              .selectAll('orderServiceBarcodes')
              .select((eb1) => [jsonObjectFrom(
                eb1.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
                  .whereRef('barcodeStocks.barcodeId', '=', 'orderServiceBarcodes.barcodeId')
                  .whereRef('barcodeStocks.warehouseId', '=', 'orders.warehouseId')
                  .whereRef('barcodeStocks.stockZoneId', '=', 'orders.stockZoneId')
                  .selectAll('barcodeStocks'),
              ).as('barcodeStock')])
              .select(['barcodes.barcode', 'barcodes.expDate', 'barcodes.lotNumber'])
              .whereRef('orderServiceItems.id', '=', 'orderServiceBarcodes.itemId'),
          ).as('itemBarcodes')))
          .where('orderId', '=', id)
          .orderBy('orderServiceItems.itemLineId asc'),
      ).as('orderItems')))
      .$if(!!getOrderPayments, (qb) => qb.select((eb) => jsonArrayFrom(
        eb.selectFrom('orderServicePayments')
          .leftJoin('orderServiceCategories as method', 'method.id', 'orderServicePayments.paymentMethodId')
          .selectAll('orderServicePayments')
          .select('method.name as paymentMethodName')
          .where('orderId', '=', id),
      ).as('orderPayments')))
      .$if(!!getPrescription, (qb) => qb.select((eb) => jsonObjectFrom(
        eb.selectFrom('clinicServicePrescriptions as prescription')
          .whereRef('prescription.code', '=', 'orders.referenceCode')
          .select(['prescription.visitId', 'prescription.createdByName']),
      ).as('prescription')))
      .$if(!!getOrderPromotions, (qb) => qb.select((eb) => jsonArrayFrom(
        eb.selectFrom('orderServicePromotions')
          .whereRef('orderServicePromotions.orderId', '=', 'orders.id')
          .where('orderServicePromotions.isActive', '=', true)
          .selectAll('orderServicePromotions'),
      ).as('orderPromotions')))
      .where('orders.id', '=', id)
      .where('orders.platformId', '=', platformId)
      .executeTakeFirst();

    let referenceOrder = null;

    if (includeReferenceOrder && result.referenceCode) {
      referenceOrder = await this.findByCode(platformId, result.referenceCode, true, true, true);
    }

    return {
      order: result,
      referenceOrder,
    };
  }

  async findByCode(platformId: number, code: string, getOrderItems: boolean = false, getOrderPayments = false, getOrderBarcodes: boolean = false) {
    return this.txHost.tx.orderServiceOrder.findFirst({
      where: {
        platformId,
        code,
      },
      include: {
        ...(getOrderItems && {
          orderServiceItems: {
            include: {
              ...(getOrderBarcodes && {
                barcode: true,
              }),
            },
          },
        }),
        orderServicePayments: getOrderPayments,
      },
    });
  }

  async findListOrdersByReferenceCode(platformId: number, referenceCode: string) {
    return this.txHost.tx.orderServiceOrder.findMany({
      where: {
        platformId,
        referenceCode,
      },
      include: {
        orderServiceItems: true,
        orderServicePayments: true,
      },
    });
  }

  async findOrderByReferenceCode(platformId: number, referenceCode: string) {
    return this.prismaService.kysely
      .selectFrom('orderServiceOrders as orders')
      .leftJoin('orderServiceCategories as branch', 'branch.id', 'orders.branchId')
      .select(['branch.color as branchColor', 'branch.name as branchName', 'branch.metadata as branchMetadata', 'branch.id as branchId'])
      .selectAll('orders')
      .select((eb) => jsonArrayFrom(
        eb.selectFrom('orderServiceItems')
          .whereRef('orderServiceItems.orderId', '=', 'orders.id')
          .selectAll('orderServiceItems')
          .leftJoin('productServiceProducts as product', 'product.id', 'orderServiceItems.productId')
          .leftJoin('productServiceProductCategory as productCategory', 'productCategory.id', 'product.categoryId')
          .leftJoin('productServiceCategories as uom', 'uom.id', 'product.uomId')
          .select('productCategory.name as categoryName')
          .select('uom.name as uomName'),
      ).as('items'))
      .where('orders.referenceCode', '=', referenceCode)
      .where('orders.platformId', '=', platformId)
      .executeTakeFirst();
  }

  async findOrderItemsByOrderId(platformId: number, orderId: number) {
    return this.txHost.tx.orderServiceItem.findMany({
      where: {
        platformId,
        orderId,
      },
    });
  }

  async createOrder(
    order: Prisma.OrderServiceOrderUncheckedCreateWithoutOrderServiceItemsInput,
  ) {
    return this.txHost.withTransaction(async () => {
      const createdOrder = await this.txHost.tx.orderServiceOrder.create({
        data: order,
      });

      const subfix = createdOrder?.id.toString(36).toUpperCase().padStart(2, '0').slice(-2);

      const updatedOrder = await this.txHost.tx.orderServiceOrder.update({
        where: { id: createdOrder.id },
        data: { code: createdOrder.code + subfix },
      });

      return {
        ...createdOrder,
        code: updatedOrder.code,
      };
    });
  }

  async createOrderItems(
    orderItems: Prisma.OrderServiceItemCreateManyInput[],
  ) {
    return this.txHost.tx.orderServiceItem.createMany({
      data: orderItems,
    });
  }

  async createOrderBarcodes(
    orderBarcodes: Prisma.OrderServiceBarcodeCreateManyInput[],
  ) {
    return this.txHost.tx.orderServiceBarcode.createMany({
      data: orderBarcodes,
      skipDuplicates: true,
    });
  }

  async updateOrderBarcode(
    platformId: number,
    itemId: number,
    itemLineId: number,
    barcodeId: number,
    quantity: number,
  ) {
    return this.txHost.tx.orderServiceBarcode.update({
      data: { quantity: { increment: quantity } },
      where: {
        platformId_itemId_barcodeId_itemLineId: {
          platformId,
          itemId,
          barcodeId,
          itemLineId,
        },
      },
    });
  }

  async duplicate(
    platformId: number,
    id: number,
    creatorUser: GetUserDto,
  ) {
    const result = await this.prismaService.$transaction(async (trx) => {
      const findById = await trx.orderServiceOrder.findUnique({
        where: { platformId, id },
        include: {
          orderServiceItems: true,
        },
      });

      const data = {
        platformId: findById.platformId,
        orderType: findById.orderType,
        code: findById.orderType + moment().utcOffset(7).format('YYMMDDHHmmssSSS'),
        referenceCode: findById.referenceCode,
        customerId: findById.customerId,
        customerName: findById.customerName,
        customerPhone: findById.customerPhone,
        customerEmail: findById.customerEmail,
        customerGroupId: findById.customerGroupId,
        customerTierId: findById.customerTierId,
        province: findById.province,
        district: findById.district,
        ward: findById.ward,
        address: findById.address,
        companyName: findById.companyName,
        taxCode: findById.taxCode,
        companyAddress: findById.companyAddress,
        companyEmail: findById.companyEmail,
        branchId: findById.branchId,
        warehouseId: findById.warehouseId,
        totalAmount: findById.totalAmount,
        status: OrderStatus.NEW,
        creatorId: creatorUser.id,
        creatorName: creatorUser.name,
      };

      const orderServiceItems = findById.orderServiceItems.map((item) => ({
        platformId: item.platformId,
        itemLineId: item.itemLineId,
        productId: item.productId,
        productName: item.productName,
        productTypeId: item.productTypeId,
        productTypeName: item.productTypeName,
        productGroup: item.productGroup,
        sku: item.sku,
        uomId: item.uomId,
        priceId: item.priceId,
        originalPrice: item.originalPrice,
        sellingPrice: item.sellingPrice,
        vatRate: item.vatRate,
        discountRate: item.discountRate,
        discountAmount: item.discountAmount,
        voucherAmount: item.voucherAmount,
        priceAfterDiscount: item.priceAfterDiscount,
        quantity: item.quantity,
        returnedQuantity: item.returnedQuantity,
        prescriptionQuantity: item.prescriptionQuantity,
        refundAmount: item.refundAmount,
        morningDosage: item.morningDosage,
        noonDosage: item.noonDosage,
        afternoonDosage: item.afternoonDosage,
        eveningDosage: item.eveningDosage,
        consultorId: item.consultorId,
        consultorName: item.consultorName,
        usageInstructions: item.usageInstructions,
        doctorNotes: item.doctorNotes,
      }));

      const duplicatedOrder = await trx.orderServiceOrder.create({
        data: {
          ...data,
          orderServiceItems: {
            createMany: {
              data: orderServiceItems,
            },
          },
        },
      });

      const subfix = duplicatedOrder?.id.toString(36).toUpperCase().padStart(2, '0').slice(-2);

      const updatedOrder = await this.txHost.tx.orderServiceOrder.update({
        where: { id: duplicatedOrder.id },
        data: { code: duplicatedOrder.code + subfix },
      });

      return {
        ...duplicatedOrder,
        code: updatedOrder.code,
      };
    });

    return result;
  }

  async updateOrder(platformId: number, id: number, updatedOrder: Prisma.OrderServiceOrderUncheckedUpdateInput, updatedOrderItems: Prisma.OrderServiceItemCreateManyOrderInput[]) {
    const { referenceCode, ...rest } = updatedOrder;

    return this.txHost.withTransaction(async () => {
      await this.txHost.tx.orderServiceBarcode.deleteMany({
        where: {
          item: {
            is: {
              orderId: id,
            },
          },
        },
      });

      await this.txHost.tx.orderServiceItem.deleteMany({
        where: {
          orderId: id,
        },
      });

      return this.txHost.tx.orderServiceOrder.update({
        where: { id, platformId },
        data: {
          ...rest,
          orderServiceItems: {
            createMany: {
              data: updatedOrderItems,
            },
          },
        },
        include: {
          orderServiceItems: true,
        },
      });
    });
  }

  async deleteOrderBarcodes(platformId: number, itemIds: number[]) {
    return this.txHost.tx.orderServiceBarcode.deleteMany({
      where: {
        platformId,
        itemId: {
          in: itemIds,
        },
      },
    });
  }

  async updateOrderStatus(platformId: number, id: number, status: OrderStatus) {
    return this.txHost.tx.orderServiceOrder.update({
      where: { platformId, id },
      data: {
        status,
      },
    });
  }

  async updateOrderPayment(
    platformId: number,
    id: number,
    cashier: { id: number, name: string },
    status: OrderStatus,
    data: CreateOrderPaymentRepoDto[],
  ) {
    const updatedOrder = await this.txHost.tx.orderServiceOrder.update({
      where: { platformId, id },
      data: {
        cashierId: cashier.id,
        cashierName: cashier.name,
        status,
      },
    });

    const createdOrderPayment = await this.txHost.tx.orderServiceOrder.update({
      where: { id },
      data: {
        orderServicePayments: {
          createMany: {
            data,
          },
        },
      },
    });

    const result = {
      ...updatedOrder,
      createdOrderPayment,
    };

    return result;
  }

  async findOrderPaymentsByOrderId(
    platformId: number,
    orderId: number,
    included?:
      {
        paymentMethod?: boolean;
      },
  ) {
    const isIncludedData = included && Object.values(included).some((value) => value === true);
    return this.txHost.tx.orderServicePayment.findMany({
      ...(isIncludedData && {
        include: {
          ...(included.paymentMethod && {
            paymentMethod: true,
          }),
        },
      }),
      where: {
        platformId,
        orderId,
      },
    });
  }

  async deleteOrderPayments(platformId: number, orderId: number) {
    return this.txHost.tx.orderServicePayment.deleteMany({
      where: {
        platformId,
        orderId,
      },
    });
  }

  async getOrderPromotions(platformId: number, orderId: number) {
    return this.txHost.tx.orderServicePromotion.findMany({
      where: {
        platformId,
        orderId,
      },
    });
  }

  async deleteOrderPromotions(platformId: number, orderId: number) {
    return this.txHost.tx.orderServicePromotion.deleteMany({
      where: {
        platformId,
        orderId,
      },
    });
  }

  async createOrderPromotions(data: Prisma.OrderServicePromotionCreateManyInput[]) {
    return this.txHost.tx.orderServicePromotion.createMany({
      data,
      skipDuplicates: true,
    });
  }

  async createOrderPayments(
    platformId: number,
    orderId: number,
    data: Prisma.OrderServicePaymentUncheckedCreateWithoutOrderInput[],
  ) {
    return this.txHost.tx.orderServicePayment.createMany({
      data: data.map((item) => ({
        ...item,
        orderId,
        platformId,
      })),
    });
  }

  async rollbackUpdateOrderPayment(platformId: number, id: number) {
    return this.txHost.withTransaction(async () => {
      const order = await this.txHost.tx.orderServiceOrder.update({
        where: { platformId, id },
        data: {
          status: OrderStatus.NEW,
          cashierId: null,
          cashierName: null,
        },
      });

      await this.txHost.tx.orderServicePayment.deleteMany({
        where: {
          orderId: id,
        },
      });

      return order;
    });
  }

  async updateReturnQuantityInOrderItemsWhenCancelReturnOrder(platformId: number, id: number) {
    const returnOrder = await this.txHost.tx.orderServiceOrder.findUnique({
      where: { platformId, id },
      include: {
        orderServiceItems: {
          include: {
            barcode: true,
          },
        },
      },
    });

    const order = await this.txHost.tx.orderServiceOrder.findFirst({
      where: {
        code: returnOrder.referenceCode,
      },
      include: {
        orderServiceItems: true,
      },
    });

    const promises = returnOrder.orderServiceItems.map(async (orderItem) => {
      const updatedItem = await this.txHost.tx.orderServiceItem.update({
        where: {
          platformId_orderId_itemLineId: {
            platformId,
            orderId: order.id,
            itemLineId: orderItem.itemLineId,
          },
        },
        data: {
          returnedQuantity: {
            decrement: orderItem.quantity,
          },
        },
      });

      const barcodePromises = orderItem.barcode.map(async (barcode) =>
        this.txHost.tx.orderServiceBarcode.update({
          where: {
            platformId_itemId_barcodeId_itemLineId: {
              platformId,
              itemId: updatedItem.id,
              barcodeId: barcode.barcodeId,
              itemLineId: barcode.itemLineId,
            },
          },
          data: {
            returnedQuantity: {
              decrement: barcode.quantity,
            },
          },
        }));

      return Promise.all(barcodePromises);
    });

    await Promise.all(promises);
  }

  async cancelOrder(platformId: number, id: number) {
    return this.txHost.tx.orderServiceOrder.update({
      where: { platformId, id },
      data: {
        status: OrderStatus.CANCELED,
      },
    });
  }

  async getOrderBarcodesByOrderId(platformId: number, orderId: number) {
    return this.prismaService.kysely.selectFrom('orderServiceOrders as orders')
      .leftJoin('orderServiceItems as items', 'items.orderId', 'orders.id')
      .rightJoin('orderServiceBarcodes as barcodes', 'barcodes.itemId', 'items.id')
      .selectAll('barcodes')
      .select(['items.productId'])
      .where('orders.platformId', '=', platformId)
      .where('orders.id', '=', orderId)
      .execute();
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
      'order_service_items',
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

  async updateReturnQuantityInOrderBarcodes(platformId: number, barcodes: {
    itemId: number;
    itemLineId: number;
    barcodeId: number;
    returnedQuantity: number;
  }[], operation: 'increment' | 'decrement') {
    await updateMultiLineQuantity<
      [platform_id: number, item_id: number, item_line_id: number, barcode_id: number, returned_quantity: number]
    >(
      this.txHost.tx,
      'order_service_barcodes',
      'returned_quantity',
      ['platform_id', 'item_id', 'item_line_id', 'barcode_id'],
      operation === 'increment' ? '+' : '-',
      barcodes.map((data) => ([
        platformId,
        data.itemId,
        data.itemLineId,
        data.barcodeId,
        data.returnedQuantity,
      ])),
    );
  }

  async getListTotalAmountByListPrescriptionCode(platformId: number, listPrescriptionCode: string[]) {
    return this.prismaService.kysely.selectFrom('orderServiceOrders as orders')
      .select(['referenceCode', 'totalAmount', 'status', 'orderType'])
      .where('orders.platformId', '=', platformId)
      .where('orders.referenceCode', 'in', listPrescriptionCode)
      .execute();
  }

  async getListTotalAmountByListVisitId(platformId: number, listVisitId: number[]) {
    return this.prismaService.kysely.selectFrom('orderServiceOrders as orders')
      .select(['visitId', 'totalAmount', 'orderType', 'referenceCode', 'code'])
      .where('orders.platformId', '=', platformId)
      .where('orders.visitId', 'in', listVisitId)
      .where(sql`orders.status::text`, 'not in', [OrderStatus.CANCELED, OrderStatus.NEW])
      .execute();
  }

  async findAllOrdersByCustomerId(platformId: number, customerId: number, filter: FilterOrderDto) {
    const orderTypeEnum = filter.orderType === 'SO' ? OrderType.SO : filter.orderType || undefined;

    return this.prismaService.kysely
      .selectFrom('orderServiceOrders as orders')
      .leftJoin('orderServiceCategories as branch', 'branch.id', 'orders.branchId')
      .select(['branch.color as branchColor', 'branch.name as branchName'])
      .selectAll('orders')
      .select(
        (eb) => [jsonArrayFrom(
          eb.selectFrom('orderServiceItems')
            .whereRef('orderServiceItems.orderId', '=', 'orders.id')
            .selectAll('orderServiceItems')
            .leftJoin('productServiceProducts as product', 'product.id', 'orderServiceItems.productId')
            .leftJoin('productServiceProductCategory as productCategory', 'productCategory.id', 'product.categoryId')
            .leftJoin('productServiceCategories as uom', 'uom.id', 'product.uomId')
            .select('productCategory.name as categoryName')
            .select('uom.name as uomName'),
        ).as('items'),
        jsonArrayFrom(
          eb.selectFrom('clinicServicePrescriptions as prescription')
            .leftJoin('authServiceUsers as user', 'user.id', 'prescription.createdById')
            .whereRef('orders.referenceCode', '=', 'prescription.code')
            .selectAll('prescription')
            .select('user.legalName')
          ,
        ).as('prescription')],
      )
      .where('orders.customerId', '=', customerId)
      .where('orders.platformId', '=', platformId)
      .where(() => sql`"orders"."order_type" = ${orderTypeEnum}::"OrderType"`)
      .execute();
  }

  async findByIdWithLatestPayment(platformId: number, id: number, hasItems: boolean = false) {
    return this.prismaService.orderServiceOrder.findFirst({
      where: {
        platformId,
        id,
      },
      include: {
        orderServicePayments: {
          take: 1,
          orderBy: {
            createdAt: 'desc',
          },
        },
        ...(hasItems && {
          orderServiceItems: {
            where: {
              isActive: true,
            },
          },
        }),
      },
    });
  }

  async updateCashier(platformId: number, id: number, data: UpdateCashierParams) {
    return this.prismaService.orderServiceOrder.update({
      where: {
        platformId,
        id,
      },
      data: {
        cashierId: data.cashierId,
        cashierName: data.cashierName,
      },
    });
  }

  async updateConsultor(platformId: number, data: UpdateConsultorDto[]) {
    const promises = data.map((item) => this.prismaService.orderServiceItem.update({
      where: {
        platformId,
        id: item.id,
      },
      data: {
        consultorId: item.consultorId ?? null,
        consultorName: item.consultorName ?? null,
      },
    }));

    const result = await Promise.all(promises);
    return result;
  }

  async getServiceItemById(id: number) {
    const serviceItem = this.prismaService.orderServiceItem.findFirst({
      where: {
        id,
      },
    });

    return serviceItem;
  }

  async findSORByIdWithItems(platformId: number, id: number) {
    return this.prismaService.orderServiceOrder.findFirst({
      where: {
        platformId,
        id,
        orderType: OrderType.SOR,
        status: OrderStatus.NEW,
      },
      include: {
        orderServiceItems: true,
      },
    });
  }

  async findOrdersByReferenceCode(platformId: number, referenceCode: string) {
    return this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        referenceCode,
        orderType: OrderType.SO,
      },
      select: {
        id: true,
        code: true,
        status: true,
      },
    });
  }

  async findOrdersForOutpatient(platformId: number, customerId: number) {
    return this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        customerId,
        status: { in: [OrderStatus.PAID, OrderStatus.EXPORTED] },
        referenceCode: {
          not: null,
        },
        AND: {
          referenceCode: {
            not: '',
          },
        },
        createdAt: {
          gte: moment.tz('2023-01-01', 'Asia/Bangkok').utc().toDate(),
        },
      },
      include: {
        orderServiceItems: {
          include: {
            unitMeasurement: {
              select: {
                name: true,
              },
            },
          },
        },
        orderServicePayments: {
          orderBy: {
            createdAt: SortOrder.DESC,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async findAllPaidOrdersByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        customerId,
        status: {
          in: [OrderStatus.PAID, OrderStatus.EXPORTED],
        },
        orderType: OrderType.SO,
      },
      include: {
        orderServiceItems: true,
        orderServicePayments: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOrdersByPromotionId(platformId: number, promotionId: number, filter: PaginationParams) {
    const { page, pageSize, promotionType } = filter;

    let query;
    switch (promotionType) {
      case PromotionType.ORDER:
      case PromotionType.AMBASSADOR:
      case PromotionType.CONVERTED_FROM_LOYALTY_POINTS:
        query = this.prismaService.kysely.selectFrom('orderServicePromotions as osp')
          .leftJoin('orderServiceOrders as orders', (join) => join.onRef('osp.orderId', '=', 'orders.id')
            .on('orders.voucherAmount', '>', '0')
            .on(sql`orders.status::text`, 'in', [OrderStatus.PAID, OrderStatus.EXPORTED])
          )
          .leftJoinLateral((eb) => eb.selectFrom('orderServicePayments')
            .whereRef('orderId', '=', 'orders.id')
            .select(['createdAt'])
            .orderBy('createdAt', 'desc')
            .limit(1).as('ospay'),
            (join) => join.onTrue()
          )
          .where('osp.promotionId', '=', promotionId)
          .select([
            'orders.id',
            'orders.code',
            'orders.customerId',
            'orders.customerName',
            'orders.status',
            'orders.totalAmount',
            'orders.voucherAmount as promotionAmount',
            'ospay.createdAt as paidAt',
          ])
          .orderBy('orders.createdAt', 'desc');
        break;
      case PromotionType.PRODUCT_QUANTITY:
      case PromotionType.PURCHASE_QUANTITY:
        query = this.prismaService.kysely.selectFrom('orderServicePromotions as osp')
          .innerJoin('orderServiceOrders as orders', (join) => join.onRef('osp.orderId', '=', 'orders.id'))
          .innerJoin('orderServiceItems as items', 'items.orderId', 'orders.id')
          .leftJoinLateral((eb) => eb.selectFrom('orderServicePayments')
            .whereRef('orderId', '=', 'orders.id')
            .select(['createdAt'])
            .orderBy('createdAt', 'desc')
            .limit(1).as('ospay'),
            (join) => join.onTrue()
          )
          .where('osp.promotionId', '=', promotionId)
          .where(sql`orders.status::text`, 'in', [OrderStatus.PAID, OrderStatus.EXPORTED])
          .groupBy(['orders.id', 'orders.code', 'orders.status', 'orders.customerId', 'orders.customerName', 'orders.totalAmount', 'orders.voucherAmount', 'ospay.createdAt'])
          .having(sql`SUM(items.voucher_amount * items.quantity)`, '>', 0)
          .select([
            'orders.id',
            'orders.code',
            'orders.customerId',
            'orders.customerName',
            'orders.status',
            'orders.totalAmount',
            sql<number>`SUM(items.voucher_amount * items.quantity)`.as('promotionAmount'),
            'ospay.createdAt as paidAt',

          ])
          .orderBy('orders.createdAt', 'desc');
        break;
      default:
        break;
    }

    const totalItems = await query.execute();
    const total = totalItems.length;
    const offset = (page - 1) * pageSize;

    const results = await query
      .offset(offset)
      .limit(pageSize)
      .execute();

    return {
      results: results.map((item) => ({
        ...item,
        paid: new Date(item.paidAt),
        platformId,
        promotionType,
        promotionId,
      })),
      total,
    };
  }

  async findOrdersByPromotionIdV2(platformId: number, promotionId: number, filter: PaginationParams) {
    const { page, pageSize, promotionType } = filter;

    let query = this.prismaService.kysely.selectFrom('orderServicePromotions as osp')
      .leftJoin('orderServiceOrders as orders', (join) => join.onRef('osp.orderId', '=', 'orders.id')
        .on('osp.amount', '>', 0)
        // .on(sql`orders.status::text`, 'in', [OrderStatus.PAID, OrderStatus.EXPORTED])
      )
      .innerJoinLateral((eb) => eb.selectFrom('orderServicePayments')
        .whereRef('orderId', '=', 'orders.id')
        .select(['createdAt'])
        .orderBy('createdAt', 'desc')
        .limit(1).as('ospay'),
        (join) => join.onTrue()
      )
      .where('osp.promotionId', '=', promotionId)
      .select([
        'orders.id',
        'orders.code',
        'orders.customerId',
        'orders.customerName',
        'orders.status',
        'orders.totalAmount',
        'osp.amount as promotionAmount',
        'ospay.createdAt as paidAt',
      ])
      .orderBy('orders.createdAt', 'desc');

    const totalItems = await query.execute();
    const total = totalItems.length;
    const offset = (page - 1) * pageSize;

    const results = await query
      .offset(offset)
      .limit(pageSize)
      .execute();

    return {
      results: results.map((item) => ({
        ...item,
        paid: new Date(item.paidAt),
        platformId,
        promotionType,
        promotionId,
      })),
      total,
    };
  }

  async getPurchaseQuantityInProductIdsByCustomerId(platformId: number, customerId: number, productIds: number[]) {
    const result = await this.prismaService.kysely.selectFrom('orderServiceItems as items')
      .leftJoin('orderServiceOrders as orders', 'orders.id', 'items.orderId')
      .where('orders.customerId', '=', customerId)
      .where('items.productId', 'in', productIds)
      .where('items.quantity', '>', 0)
      .where(() => sql`"orders"."status" = ANY(ARRAY[${OrderStatus.PAID}::"OrderStatus", ${OrderStatus.EXPORTED}::"OrderStatus"])`)
      .where(() => sql`"orders"."order_type" = ${OrderType.SO}::"OrderType"`)
      .where('orders.platformId', '=', platformId)
      .where('orders.isActive', '=', true)
      .select(['items.productId', ({ fn }) => fn.count('items.id').distinct().as('purchaseQuantity')])
      .groupBy('items.productId')
      .execute();

    return result;
  }

  async updatePreviousLoyaltyPoint(platformId: number, id: number, previousLoyaltyPoint: number) {
    return this.prismaService.orderServiceOrder.update({
      where: {
        platformId,
        id,
      },
      data: {
        previousLoyaltyPoint,
      },
    });
  }

  async getAmountOfProductSold(platformId: number, from: string, to: string) {
    return this.prismaReportService.kysely
      .with('filteredPayments', (db) =>
        db.selectFrom('orderServicePayments as osp')
          .select([
            'osp.orderId as orderId',
            sql`MAX("osp"."created_at")`.as('paymentDate'),
          ])
          .distinct()
          .groupBy('osp.orderId')
          .having(sql`MAX("osp"."created_at")`, '>=', moment(from).toDate())
          .having(sql`MAX("osp"."created_at")`, '<', moment(to).toDate()))
      .selectFrom('filteredPayments as payments')
      .innerJoin('orderServiceOrders as o', 'o.id', 'payments.orderId')
      .innerJoin('orderServiceItems as osi', 'osi.orderId', 'o.id')
      .innerJoin('orderServiceCategories as w', 'w.id', 'o.warehouseId')
      .select([
        'osi.productId',
        'osi.productName',
        'osi.sku',
        'w.id as warehouseId',
        'w.name as warehouseName',
        sql<string>`SUM(CASE WHEN CAST(o.order_type AS TEXT) = 'SO' THEN osi.quantity ELSE -osi.quantity END)`.as('soldQuantity'),
      ])
      .where('o.platformId', '=', platformId)
      .where(sql<string>`CAST(o.status AS TEXT)`, 'in', ['PAID', 'EXPORTED', 'REFUNDED', 'IMPORTED'])
      .where('osi.quantity', '>', 0)
      .groupBy([
        'osi.productId',
        'osi.productName',
        'osi.sku',
        'w.name',
        'w.id',
      ])
      .execute();
  }

  async findOrdersByVisitId(platformId: number, visitId: number) {
    return this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        visitId,
      },
    });
  }

  async findOrderItemsByVisitIds(platformId: number, visitIds: number[], search?: string) {
    return this.prismaService.kysely
      .with('orderItemsData', (db) =>
        db.selectFrom('orderServiceItems as items')
          .leftJoin('orderServiceOrders as orders', 'orders.id', 'items.orderId')
          .leftJoin('orderServiceCategories as uom', 'uom.id', 'items.uomId')
          .select([
            'items.productId',
            'items.productName',
            'uom.name as uomName',
            'items.usageInstructions',
            'items.doctorNotes',
            'items.adviceNurse',
            sql<number>`items.quantity - items.returned_quantity`.as('actualPurchaseQuantity'),
            'items.createdAt',
            'items.productGroup',
            sql<number>`(
              SELECT COUNT(*) + 1
              FROM order_service_items prev_items
              JOIN order_service_orders prev_orders ON prev_orders.id = prev_items.order_id
              WHERE prev_orders.customer_id = orders.customer_id
              AND prev_orders.is_active = true
              AND CAST(prev_orders.status AS TEXT) IN (${OrderStatus.PAID}, ${OrderStatus.EXPORTED})
              AND prev_orders.id < orders.id
              AND prev_items.product_id = items.product_id
              AND prev_items.is_active = true
              AND prev_items.quantity - prev_items.returned_quantity > 0
            )`.as('purchaseCount'),
            'orders.visitId',
          ])
          .where('items.platformId', '=', platformId)
          .where('items.isActive', '=', true)
          .where(sql<number>`items.quantity - items.returned_quantity`, '>', 0)
          .where('orders.visitId', 'in', visitIds)
          .where('orders.isActive', '=', true)
          .where(sql<string>`CAST(orders.status AS TEXT)`, 'in', [OrderStatus.PAID, OrderStatus.EXPORTED])
          .$if(!!search, (qb) => qb.where((qb1) => qb1.or([
            qb1.eb('items.productName', 'ilike', `%${search}%`),
            qb1.eb('items.sku', 'ilike', `%${search}%`),
          ]))))
      .selectFrom('orderItemsData')
      .select([
        'visitId',
        sql<{
          productId: number;
          productName: string;
          uomName: string;
          usageInstructions: string;
          doctorNotes: string;
          actualPurchaseQuantity: number;
          createdAt: Date;
          group: ProductGroup;
          purchaseCount: number;
        }[]>`json_agg(json_build_object(
          'productId', "product_id",
          'productName', "product_name",
          'uomName', "uom_name",
          'usageInstructions', "usage_instructions",
          'doctorNotes', "doctor_notes",
          'actualPurchaseQuantity', "actual_purchase_quantity",
          'createdAt', "created_at",
          'group', "product_group",
          'purchaseCount', "purchase_count",
          'adviceNurse', "advice_nurse"
        ))`.as('items'),
      ])
      .groupBy('visitId')
      .orderBy('visitId', 'desc')
      .execute();
  }

  async calculateAccumulatedDoseByVisits(visitIds: number[], productAccumulatedDoses: { productId: number, accumulatedDose: number }[]) {
    if (!productAccumulatedDoses || productAccumulatedDoses.length === 0) {
      return [];
    }

    if (!visitIds || visitIds.length === 0) {
      return [];
    }

    const result = await this.prismaService.kysely
      .selectFrom('orderServiceOrders as oso')
      .leftJoin('orderServiceItems as osi', 'osi.orderId', 'oso.id')
      .where('oso.visitId', 'in', visitIds)
      .where('osi.productId', 'in', productAccumulatedDoses.map((item) => Number(item.productId)))
      .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
      .select([
        'oso.visitId',
        sql`CAST(SUM(
    CASE 
    ${sql.join(
          productAccumulatedDoses.map((item) =>
            sql`WHEN osi.product_id = ${Number(item.productId)} 
            THEN (osi.quantity - COALESCE(osi.returned_quantity, 0)) * ${Number(item.accumulatedDose)}`),
          sql` `,
        )}
    ELSE 0 
  END
  ) AS FLOAT)`.as('totalAccumulatedDose'),
      ])
      .groupBy('oso.visitId')
      .execute();

    return result.map((item) => ({
      visitId: item.visitId,
      totalAccumulatedDose: Number(item.totalAccumulatedDose),
    }));
  }

  async getQuantityProductOfVisit(platformId: number, from: string, to: string, productIds: number[]) {
    const result = await this.prismaService.kysely
      .with('filteredPayments', (db) =>
        db.selectFrom('orderServicePayments as osp')
          .select([
            'osp.orderId as orderId',
            sql`MAX("osp"."created_at")`.as('paymentDate'),
          ])
          .groupBy('osp.orderId')
          .having(sql`MAX("osp"."created_at")`, '>=', moment(from).toDate())
          .having(sql`MAX("osp"."created_at")`, '<', moment(to).toDate()))
      .selectFrom('filteredPayments as payments')
      .innerJoin('orderServiceOrders as orders', 'orders.id', 'payments.orderId')
      .innerJoin('orderServiceItems as orderItems', 'orderItems.orderId', 'orders.id')
      .select([
        'orders.visitId',
        'orderItems.productId',
        sql<number>`CAST(SUM(CASE WHEN CAST(orders.order_type AS TEXT) = 'SOR' THEN -order_items.quantity ELSE order_items.quantity END) AS INTEGER)`.as('quantity'),
      ])
      .where('orders.platformId', '=', platformId)
      .where('orderItems.productId', 'in', productIds)
      .where(sql<string>`CAST(orders.status AS TEXT)`, 'in', ['PAID', 'EXPORTED', 'REFUNDED', 'IMPORTED'])
      .where('orders.visitId', 'is not', null)
      .groupBy([
        'orders.visitId',
        'orderItems.productId',
      ])
      .execute();

    return result;
  }

  async findFirstVisitReachingAccumulatedDose(
    visitIds: number[],
    productAccumulatedDoses: { productId: number; accumulatedDose: number }[],
    targetTotalAccumulatedDose: number,
  ) {
    if (!productAccumulatedDoses?.length || !visitIds?.length) {
      return null;
    }

    const result = await this.prismaService.kysely
      .selectFrom('orderServiceOrders as oso')
      .leftJoin('orderServiceItems as osi', 'osi.orderId', 'oso.id')
      .where('oso.visitId', 'in', visitIds)
      .where('osi.productId', 'in', productAccumulatedDoses.map((item) => Number(item.productId)))
      .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
      .where('oso.referenceCode', 'is not', null)
      .select([
        'oso.visitId',
        sql`CAST(SUM(SUM(
  CASE 
  ${sql.join(
          productAccumulatedDoses.map((item) =>
            sql`WHEN osi.product_id = ${Number(item.productId)} 
          THEN (osi.quantity - COALESCE(osi.returned_quantity, 0)) * ${Number(item.accumulatedDose)}`),
          sql` `,
        )}
  ELSE 0 
  END
)) OVER (ORDER BY oso.visit_id) AS FLOAT)`.as('runningTotal'),
      ])
      .groupBy(['oso.visitId'])
      .orderBy('oso.visitId', 'asc')
      .execute();

    const targetVisit = result.find((item) =>
      Number(item.runningTotal) >= targetTotalAccumulatedDose);

    return {
      visitId: targetVisit?.visitId || 0,
      accumulatedDoseAtVisit: Number(targetVisit?.runningTotal) || 0,
    };
  }

  async calculateAccumulatedDoseByTreatmentDoses(
    treatmentDoses: {
      treatmentDoseId: number;
      visitIds: number[];
      endDate?: string;
    }[],
    productAccumulatedDoses: { productId: number; accumulatedDose: number }[],
  ) {
    if (!productAccumulatedDoses?.length || !treatmentDoses?.length) {
      return [];
    }

    const allVisitIds = [...new Set(treatmentDoses.flatMap((td) => td.visitIds))];
    if (!allVisitIds.length) {
      return [];
    }

    const baseQuery = this.prismaService.kysely
      .selectFrom('orderServiceOrders as oso')
      .leftJoin('orderServiceItems as osi', 'osi.orderId', 'oso.id')
      .where('oso.visitId', 'in', allVisitIds)
      .where('osi.productId', 'in', productAccumulatedDoses.map((item) => Number(item.productId)))
      .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', ['PAID', 'EXPORTED']);

    const results = await Promise.all(
      treatmentDoses.map(async ({ treatmentDoseId, visitIds, endDate }) => {
        let query = baseQuery
          .where('oso.visitId', 'in', visitIds);

        if (endDate) {
          query = query.where('oso.createdAt', '<', moment(endDate).toDate());
        }

        const visitResults = await query
          .select([
            'oso.visitId',
            sql`CAST(SUM(
              CASE 
              ${sql.join(
              productAccumulatedDoses.map((item) =>
                sql`WHEN osi.product_id = ${Number(item.productId)} 
                  THEN (osi.quantity - COALESCE(osi.returned_quantity, 0)) * ${Number(item.accumulatedDose)}`),
              sql` `,
            )}
              ELSE 0 
              END
            ) AS FLOAT)`.as('totalAccumulatedDose'),
          ])
          .groupBy('oso.visitId')
          .execute();

        return {
          treatmentDoseId,
          visits: visitResults.map((item) => ({
            visitId: item.visitId,
            totalAccumulatedDose: Number(item.totalAccumulatedDose),
          })),
        };
      }),
    );

    return results;
  }

  async findVisitsByCustomerProduct(customerId: number, productIds: number[]) {
    const result = await this.prismaService.kysely
      .selectFrom('orderServiceOrders as oso')
      .leftJoin('orderServiceItems as osi', 'osi.orderId', 'oso.id')
      .where('oso.customerId', '=', customerId)
      .where('osi.productId', 'in', productIds)
      .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
      .select([
        'oso.visitId',
      ])
      .groupBy('oso.visitId')
      .execute();

    return result.map((item) => item.visitId);
  }

  async getUniqueCreatedDates(customerId: number, productIds: number[]) {
    const result = await this.prismaService.kysely
      .selectFrom('orderServiceOrders as oso')
      .leftJoin('orderServiceItems as osi', 'osi.orderId', 'oso.id')
      .where('oso.customerId', '=', customerId)
      .where('osi.productId', 'in', productIds)
      .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
      .select([
        sql<string>`DATE_TRUNC('day', "oso"."created_at")`.as('createdDate'),
      ])
      .groupBy('createdDate')
      .orderBy('createdDate', 'desc')
      .execute();

    return result.map((item) => item.createdDate);
  }

  async getNetQuantityByCustomerAndProducts(customerIds: number[], productIds: number[]) {
    return this.prismaService.kysely
      .with('filteredPayments', (db) =>
        db.selectFrom('orderServicePayments as osp')
          .select([
            'osp.orderId',
            sql`MAX("osp"."created_at")`.as('paymentDate'),
          ])
          .where('osp.orderId', 'in', (eb) =>
            eb.selectFrom('orderServiceOrders as oso')
              .select('oso.id')
              .where('oso.customerId', 'in', customerIds)
              .where(sql<string>`CAST("oso"."status" AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
              .where('oso.referenceCode', 'is not', null)
              .where('oso.visitId', 'is not', null)
              .distinct())
          .groupBy('osp.orderId'))
      .with('mainOrders', (db) =>
        db.selectFrom('orderServiceOrders as oso')
          .select(['oso.id', 'oso.code', 'oso.referenceCode', 'oso.visitId', 'oso.customerId'])
          .where('oso.customerId', 'in', customerIds)
          .where(sql<string>`CAST("oso"."status" AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
          .where('oso.referenceCode', 'is not', null)
          .where('oso.visitId', 'is not', null))
      .with('returnSummary', (db) =>
        db.selectFrom('orderServiceOrders as ro')
          .innerJoin('orderServiceItems as ri', 'ri.orderId', 'ro.id')
          .select([
            'ro.referenceCode',
            'ri.productId',
            sql<number>`SUM("ri"."quantity")`.as('returned_qty'),
          ])
          .where(sql<string>`CAST("ro"."status" AS TEXT)`, 'in', ['REFUNDED', 'IMPORTED'])
          .where('ro.referenceCode', 'in', (eb) =>
            eb.selectFrom('mainOrders as mo')
              .select('mo.code'))
          .where('ri.productId', 'in', productIds)
          .groupBy(['ro.referenceCode', 'ri.productId']))
      .selectFrom('filteredPayments as fp')
      .innerJoin('mainOrders as mo', 'mo.id', 'fp.orderId')
      .innerJoin('orderServiceItems as osi', 'osi.orderId', 'mo.id')
      .leftJoin('returnSummary as rs', (join) =>
        join.onRef('rs.referenceCode', '=', 'mo.code')
          .onRef('rs.productId', '=', 'osi.productId'))
      .select([
        'fp.paymentDate as createdAt',
        'mo.referenceCode',
        'mo.visitId',
        'mo.customerId',
        'osi.productId',
        sql<number>`SUM("osi"."quantity" - COALESCE("rs"."returned_qty", 0))::INTEGER`.as('quantity'),
      ])
      .where('osi.productId', 'in', productIds)
      .groupBy(['fp.paymentDate', 'mo.referenceCode', 'mo.visitId', 'osi.productId', 'mo.customerId'])
      .having(sql<number>`SUM("osi"."quantity" - COALESCE("rs"."returned_qty", 0))`, '>', 0)
      .orderBy('fp.paymentDate', 'asc')
      .execute();
  }

  async updateAdviceNurse(platformId: number, visitId: number, adviceNurse: string) {
    return this.prismaService.orderServiceItem.updateMany({
      where: {
        platformId,
        order: {
          visitId,
        },
      },
      data: {
        adviceNurse,
      },
    });
  }

  async updateOrderItemComponents(platformId: number, id: number, components: Prisma.InputJsonObject) {
    return this.txHost.tx.orderServiceItem.update({
      where: {
        platformId,
        id,
      },
      data: {
        components,
      },
    });
  }

  async checkCustomerHasOrdersByStatus(customerId: number, statuses: string[]) {
    const result = await this.prismaService.kysely
      .selectFrom('orderServiceOrders as oso')
      .select(({ fn }) => fn.count<number>('oso.id').as('count'))
      .where('oso.customerId', '=', customerId)
      .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', statuses)
      .executeTakeFirstOrThrow();

    return result.count > 0;
  }

  async findFirstOrderWithAtLeastOneService(platformId: number, customerId: number) {
    return this.prismaService.orderServiceOrder.findFirst({
      where: {
        platformId,
        customerId,
        status: {
          in: [OrderStatus.NEW, OrderStatus.PAID, OrderStatus.EXPORTED],
        },
        orderServiceItems: {
          some: {
            productGroup: ProductGroup.SERVICE,
          },
        },
      },
    });
  }

  async checkIfCustomerHasOrderWithVoucherId(platformId: number, customerId: number, voucherId: number) {
    return this.prismaService.orderServiceOrder.findFirst({
      where: {
        platformId,
        customerId,
        status: {
          not: OrderStatus.CANCELED,
        },
        orderServicePromotions: {
          some: {
            voucherId,
          },
        },
      },
    });
  }
}
