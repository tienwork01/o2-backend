/* eslint-disable default-case */
import {
  COMMON_CONSTANT, Errors, ExportTypeNames, ImportTypeNames,
} from '@n-constants';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { UpdateOrderStatusRequest } from '@n-protos/gen/src/protos/order-services_pb';
import { UpdatePurchasingOrderStatusRequest } from '@n-protos/gen/src/protos/purchasing-services_pb';
import { generateCode } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  CategoryType, ExportRequestStatus, ImportTransactionStatus, OrderStatus,
  OrderType, PurchasingOrderStatus,
  Prisma,
  WarehouseTransferStatus,
} from '@prisma/client';
import { OrderByDirectionExpression, sql } from 'kysely';
import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres';
import { firstValueFrom } from 'rxjs';
import { CategoriesRepository } from '../categories/categories.repository';
import { CreateExportRequestItemParams } from '../export-request-items/dto/create-export-request-item.dto';
import { ImportRequestService } from '../import-requests/import-request.service';
import { ImportTransactionRepository } from '../import-transactions/import-transaction.repository';
import { WarehouseTransferRepository } from '../warehouse-transfers/warehouse-transfer.repository';
import { FilterExportRequestParams } from './dtos/filter-export-requests.dto';

type CreateExportRequestItemRepoParams = CreateExportRequestItemParams & {
  platformId: number;
  creatorId: number,
  creatorName: string,
};

type IInterTransfer = {
  requestType: string,
  items?: {
    productId: number,
    productName: string,
    sku: string,
    uomId: number,
    uomName: string,
    lineItemId: number,
    requestedQuantity: number,
  }[],
};

type RequestItem = {
  productId: number;
  productName: string;
  sku: string;
  uomId: number;
  uomName: string;
  lineItemId: number;
  requestedQuantity: number;
};

type IRequest = { requestId: number, requestItemCount: number };

@Injectable()
export class ExportRequestsRepository implements OnModuleInit {
  private orderClient;

  private purchasingClient;

  constructor(
    private readonly prisma: PrismaService,
    private readonly prismaReplica: PrismaReplicaService,
    private readonly categoryRepository: CategoriesRepository,
    private readonly warehouseTransferRepository: WarehouseTransferRepository,
    private readonly importRequestService: ImportRequestService,
    private readonly importTransactionRepository: ImportTransactionRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject('ORDER') private readonly orderGrpc: ClientGrpc,
    @Inject('PURCHASING') private readonly purchasingGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.orderClient = this.orderGrpc.getService('OrderServices');
    this.purchasingClient = this.purchasingGrpc.getService('PurchasingServices');
  }

  async transaction(callback: (prisma: PrismaService) => Promise<any>) {
    return this.prisma.$transaction(callback);
  }

  private queryFilter(platformId: number, filter: FilterExportRequestParams, isExport: boolean = false) {
    const {
      search,
      typeIds,
      warehouseIds,
      statuses,
      creatorIds,
      from,
      to,
      isActive,
      skus,
    } = filter;

    const prisma = isExport ? this.prismaReplica : this.prisma;

    return prisma.kysely
      .selectFrom('warehouseServiceExportRequests as requests')
      .leftJoin(
        'warehouseServiceCategories as type',
        'type.id',
        'requests.typeId',
      )
      .leftJoin(
        'warehouseServiceCategories as warehouse',
        'warehouse.id',
        'requests.warehouseId',
      )
      .where('requests.platformId', '=', platformId)
      .where('requests.isActive', '=', true)
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('requests.code', 'ilike', `%${search}%`),
          eb('requests.referenceCode', 'ilike', `%${search}%`),
        ])))
      .$if(!!typeIds && typeIds.length > 0, (qb) => qb.where('requests.typeId', 'in', typeIds))
      .$if(!!warehouseIds && warehouseIds.length > 0, (qb) =>
        qb.where('requests.warehouseId', 'in', warehouseIds))
      .$if(!!statuses && statuses.length > 0, (qb) => qb.where(sql<string>`CAST(requests.status AS TEXT)`, 'in', statuses))
      .$if(isActive === true || isActive === false, (qb) =>
        qb.where(sql<string>`CAST(requests.status AS TEXT)`, isActive ? '!=' : '=', ExportRequestStatus.CANCELED))
      .$if(!!creatorIds && creatorIds.length > 0, (qb) =>
        qb.where('requests.creatorId', 'in', creatorIds))
      .$if(!!skus && skus.length > 0, (qb) =>
        qb.where((eb) =>
          eb.exists(
            eb.selectFrom('warehouseServiceExportRequestItems as items')
              .whereRef('items.requestId', '=', 'requests.id')
              .where('items.sku', 'in', skus),
          )))
      .$if(!!from, (qb) =>
        qb.where('requests.createdAt', '>=', from))
      .$if(!!to, (qb) => qb.where('requests.createdAt', '<=', to));
  }

  async findExportRequests(platformId: number, filter: FilterExportRequestParams) {
    const {
      sortBy,
      sortDirection,
      page,
      pageSize,
    } = filter;

    return this.queryFilter(platformId, filter)
      .leftJoin(
        'warehouseServiceExportRequestItems as items',
        'items.requestId',
        'requests.id',
      )
      .select(({ fn }) => [
        'requests.id',
        'requests.code',
        'requests.referenceCode',
        fn.count<string>('items.sku').distinct().as('skuQuantity'),
        'warehouse.id as warehouseId',
        'warehouse.name as warehouseName',
        'warehouse.color as warehouseColor',
        'type.id as typeId',
        'type.name as typeName',
        'type.color as typeColor',
        'requests.status',
        'requests.createdAt',
        'requests.creatorName',
      ])
      .select((eb) => [
        jsonObjectFrom(
          eb.selectFrom('warehouseServiceWarehouseTransfers as warehouseTransfers')
            .whereRef('warehouseTransfers.code', '=', 'requests.referenceCode')
            .where('type.name', 'ilike', ExportTypeNames.WAREHOUSE_TRANSFER)
            .innerJoin('warehouseServiceCategories as importWarehouse', 'importWarehouse.id', 'warehouseTransfers.importWarehouseId')
            .select([
              'importWarehouse.id',
              'importWarehouse.name',
              'importWarehouse.color',
            ]),
        ).as('importWarehouse'),
      ])
      .groupBy([
        'requests.id',
        'warehouse.id',
        'type.id',
      ])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      // Sort
      .$if(sortBy === 'code' && !!sortDirection, (qb) =>
        qb.orderBy('requests.code', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'referenceCode' && !!sortDirection, (qb) =>
        qb.orderBy('requests.referenceCode', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'exportType' && !!sortDirection, (qb) =>
        qb.orderBy('typeName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'warehouse' && !!sortDirection, (qb) =>
        qb.orderBy('warehouseName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'status' && !!sortDirection, (qb) =>
        qb.orderBy('requests.status', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'creator' && !!sortDirection, (qb) =>
        qb.orderBy('creatorName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'createdAt' && !!sortDirection, (qb) =>
        qb.orderBy('requests.createdAt', sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  count(platformId: number, filter: FilterExportRequestParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<number>('requests.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async create(
    order: Prisma.WarehouseServiceExportRequestUncheckedCreateInput,
    items: CreateExportRequestItemRepoParams[],
  ) {
    return this.txHost.tx.warehouseServiceExportRequest.create({
      data: {
        ...order,
        warehouseExportRequestItems: {
          createMany: {
            data: items,
          },
        },
      },
    });
  }

  async export(platformId: number, filter: FilterExportRequestParams) {
    return this.queryFilter(platformId, filter, true)
      .select([
        'requests.id',
        'requests.code',
        'requests.referenceCode',
        'warehouse.id as warehouseId',
        'warehouse.name as warehouseName',
        'warehouse.color as warehouseColor',
        'type.id as typeId',
        'type.name as typeName',
        'type.color as typeColor',
        'requests.status',
        'requests.createdAt',
        'requests.creatorName',
        'requests.note',
      ])
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('warehouseServiceExportRequestItems as items')
            .whereRef('requests.id', '=', 'items.requestId')
            .select([
              'items.id',
              'items.productName as name',
              'items.sku',
              'items.uomName as unit',
              'items.requestedQuantity',
              'items.exportedQuantity',
            ]),
        ).$notNull().as('items'),
      ])
      .groupBy([
        'requests.id',
        'warehouse.id',
        'type.id',
      ])
      .execute();
  }

  async findExportRequestById(platformId: number, id: number, include?: Prisma.WarehouseServiceExportRequestInclude) {
    return this.txHost.tx.warehouseServiceExportRequest.findUnique({
      where: { platformId, id },
      include,
    });
  }

  async findOneWithProductStock(platformId: number, id: number) {
    return this.prisma.kysely.selectFrom('warehouseServiceExportRequests as requests')
      .selectAll('requests')
      .leftJoin(
        'warehouseServiceCategories as type',
        'type.id',
        'requests.typeId',
      )
      .leftJoin(
        'warehouseServiceCategories as warehouse',
        'warehouse.id',
        'requests.warehouseId',
      )
      .select((eb) => [
        'warehouse.id as warehouseId',
        'warehouse.name as warehouseName',
        'warehouse.color as warehouseColor',
        'type.id as typeId',
        'type.name as typeName',
        'type.color as typeColor',
        jsonArrayFrom(
          eb.selectFrom('warehouseServiceExportRequestItems as items')
            .selectAll('items')
            .select(({ selectFrom }) => [
              selectFrom('warehouseServiceProductStocks as productStock')
                .select(({ fn }) => [
                  fn.sum<number>('productStock.availableQuantity').as('quantity'),
                ])
                .whereRef('productStock.warehouseId', '=', 'requests.warehouseId')
                .whereRef('productStock.productId', '=', 'items.productId')
                .as('availableQuantity'),
            ])
            .whereRef('items.requestId', '=', 'requests.id'),
        ).as('items'),
      ])
      .where('requests.id', '=', id)
      .where('requests.platformId', '=', platformId)
      .executeTakeFirst();
  }

  async close(exportRequestId: number) {
    const result = await this.prisma.warehouseServiceExportRequest.update({
      where: { id: exportRequestId, status: ExportRequestStatus.PARTIAL_OPEN },
      data: {
        status: ExportRequestStatus.PARTIAL_CLOSED,
      },
    });

    const updateOrderStatusRequest = new UpdatePurchasingOrderStatusRequest({
      platformId: result.platformId,
      code: result.referenceCode,
      status: PurchasingOrderStatus.PARTIALLY_EXPORTED_CLOSED,
    });

    const updateOrderStatus = this.purchasingClient.updatePurchasingOrderStatus(updateOrderStatusRequest);

    try {
      await firstValueFrom(updateOrderStatus);
    } catch {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_FAILED_TO_UPDATE);
    }

    return result;
  }

  async cancel(platformId: number, exportRequestId: number) {
    return this.txHost.tx.warehouseServiceExportRequest.update({
      where: {
        platformId,
        id: exportRequestId,
        status: ExportRequestStatus.NEW,
      },
      data: {
        status: ExportRequestStatus.CANCELED,
      },
    });
  }

  async deleteById(platformId: number, id: number) {
    return this.prisma.$transaction(async (tx) => {
      // Xoá toàn bộ items trước
      await tx.warehouseServiceExportRequestItem.deleteMany({
        where: { requestId: id },
      });

      // Xoá phiếu request
      return tx.warehouseServiceExportRequest.delete({
        where: { platformId, id },
        include: { warehouseExportRequestItems: true },
      });
    });
  }

  async duplicate(
    code: string,
    exportRequestId: number,
    user: GetUserDto,
  ) {
    const result = await this.prisma.$transaction(async (trx) => {
      const exportRequest = await trx.warehouseServiceExportRequest.findUnique({
        where: { id: exportRequestId },
        include: {
          warehouseExportRequestItems: true,
        },
      });

      const data = {
        platformId: exportRequest.platformId,
        code,
        referenceCode: exportRequest.referenceCode,
        warehouseId: exportRequest.warehouseId,
        typeId: exportRequest.typeId,
        note: exportRequest.note,
        status: ExportRequestStatus.NEW,
        creatorId: user.id,
        creatorName: user.name,
      };

      const items = exportRequest.warehouseExportRequestItems.map((item) => ({
        platformId: item.platformId,
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        uomId: item.uomId,
        uomName: item.uomName,
        lineItemId: item.lineItemId,
        requestedQuantity: item.requestedQuantity,
        exportedQuantity: 0,
        creatorId: user.id,
        creatorName: user.name,
      }));

      const duplicatedRequest = await trx.warehouseServiceExportRequest.create({
        data: {
          ...data,
          warehouseExportRequestItems: {
            createMany: {
              data: items,
            },
          },
        },
      });

      return duplicatedRequest;
    });

    return result;
  }

  async findByCode(
    platformId: number,
    code: string,
  ) {
    return this.prisma.warehouseServiceExportRequest.findFirst({
      where: {
        platformId,
        code,
      },
    });
  }

  async findByReferenceCode(
    platformId: number,
    referenceCode: string,
  ) {
    return this.prisma.warehouseServiceExportRequest.findFirst({
      where: {
        platformId,
        referenceCode,
      },
    });
  }

  async checkRequestedQuantity(platformId: number, id: number) {
    const exportRequest = await this.txHost.tx.warehouseServiceExportRequest.findUnique({
      where: { platformId, id },
      include: {
        warehouseExportRequestItems: true,
      },
    });

    const { warehouseExportRequestItems: items } = exportRequest;

    const isAvailable = items.every((item) => item.requestedQuantity === item.exportedQuantity);

    return isAvailable;
  }

  async updateStatusByRequestId(
    platformId: number,
    request: IRequest,
    interTransfer: IInterTransfer,
    exportTransactionItems?: Prisma.WarehouseServiceExportTransactionItemCreateManyTransactionInput[],
  ) {
    const { requestId, requestItemCount } = request;
    const { items: requestItems, requestType } = interTransfer;
    const exportRequestItems = await this.txHost.tx.$queryRaw`
      SELECT CAST(COUNT(*) AS INTEGER) FROM warehouse_service_export_request_items WHERE 
        platform_id = ${platformId} AND
        request_id = ${requestId} AND
        requested_quantity = exported_quantity
    `;

    // Check if all items in export request are exported
    const exportRequestStatus = requestItemCount === exportRequestItems[0].count ?
      ExportRequestStatus.DONE : ExportRequestStatus.PARTIAL_OPEN;

    const exportRequest = await this.txHost.tx.warehouseServiceExportRequest.findUnique({
      where: { id: requestId, platformId },
    });

    // Update export request status
    await this.txHost.tx.warehouseServiceExportRequest.update({
      where: { id: requestId, platformId },
      data: { status: exportRequestStatus },
    });

    // if export request is done, update order status
    if (exportRequestStatus === ExportRequestStatus.DONE) {
      switch (requestType) {
        case ExportTypeNames.SALES_ORDER: {
          if (
            exportRequest.referenceCode &&
            exportRequest.referenceCode.startsWith(OrderType.SO)
          ) {
            const updateOrderStatusRequest = new UpdateOrderStatusRequest({
              platformId,
              orderCode: exportRequest.referenceCode,
              status: OrderStatus.EXPORTED,
            });

            const updateOrderStatus = this.orderClient.updateOrderStatus(updateOrderStatusRequest);

            try {
              await firstValueFrom(updateOrderStatus);
            } catch {
              throw new BaseException(Errors.ORDER.ORDER_FAIL_TO_UPDATE);
            }
          }
          break;
        }
        case ExportTypeNames.WAREHOUSE_TRANSFER: {
          await this.createImportRequestAndDraftImportTransaction(platformId, exportRequest.referenceCode, WarehouseTransferStatus.WAIT_FOR_IMPORT, requestItems, exportTransactionItems);
          break;
        }
        case ExportTypeNames.SKIN_CARE:
        case ExportTypeNames.ZONE_TRANSFER:
        case ExportTypeNames.DESTRUCTION:
        case ExportTypeNames.OTHER: {
          break;
        }
      }
    } else {
      switch (requestType) {
        case ExportTypeNames.WAREHOUSE_TRANSFER: {
          await this.createImportRequestAndDraftImportTransaction(platformId, exportRequest.referenceCode, WarehouseTransferStatus.EXPORTING, requestItems, exportTransactionItems);
          break;
        }
        case ExportTypeNames.SKIN_CARE:
        case ExportTypeNames.SALES_ORDER:
        case ExportTypeNames.ZONE_TRANSFER:
        case ExportTypeNames.RETURN_TO_SUPPLIER:
        case ExportTypeNames.DESTRUCTION:
        case ExportTypeNames.OTHER: {
          break;
        }
      }
    }

    if (requestType === ExportTypeNames.WAREHOUSE_TRANSFER) {
      await this.txHost.tx.$queryRaw`
          UPDATE warehouse_service_warehouse_transfer_items AS wti
          SET exported_quantity = (
              SELECT COALESCE(SUM(eri.exported_quantity), 0)
              FROM warehouse_service_export_requests AS er
              JOIN warehouse_service_export_request_items AS eri ON er.id = eri.request_id
              WHERE er.reference_code = (
                  SELECT wt.code
                  FROM warehouse_service_warehouse_transfers AS wt
                  WHERE wt.id = wti.request_id
              )
              AND er.status != 'CANCELED'
              AND eri.product_id = wti.product_id
          )
          WHERE EXISTS (
              SELECT 1
              FROM warehouse_service_warehouse_transfers AS wt
              JOIN warehouse_service_export_requests AS er ON wt.code = er.reference_code
              WHERE wt.id = wti.request_id
              AND er.status != 'CANCELED'
              AND wt.code = ${exportRequest.referenceCode}
          )`;
    }

    // There is a new reference code, please update it to the supplier.
    if (requestType === ExportTypeNames.RETURN_TO_SUPPLIER && !!exportRequest.referenceCode) {
      let status: PurchasingOrderStatus;

      if (exportRequestStatus === ExportRequestStatus.DONE) {
        status = PurchasingOrderStatus.EXPORTED;
      } else {
        status = PurchasingOrderStatus.PARTIALLY_EXPORTED_OPEN;
      }

      const updateOrderStatusRequest = new UpdatePurchasingOrderStatusRequest({
        platformId,
        code: exportRequest.referenceCode,
        status,
      });

      const updateOrderStatus = this.purchasingClient.updatePurchasingOrderStatus(updateOrderStatusRequest);

      try {
        await firstValueFrom(updateOrderStatus);
      } catch {
        throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_FAILED_TO_UPDATE);
      }
    }

    return exportRequestStatus;
  }

  private async createImportRequestAndDraftImportTransaction(
    platformId: number,
    referenceCode: string,
    status: WarehouseTransferStatus,
    requestItems: RequestItem[],
    exportTransactionItems: Prisma.WarehouseServiceExportTransactionItemCreateManyTransactionInput[],
  ) {
    const warehouseTransfer = await this.warehouseTransferRepository.findByCode(platformId, referenceCode);

    const importTypes = await this.categoryRepository.getCategories(platformId, CategoryType.import_type);
    const importTypeId = importTypes.find((type) => type.name === ImportTypeNames.WAREHOUSE_TRANSFER)?.id;

    const creatorUser = {
      id: warehouseTransfer.creatorId,
      name: warehouseTransfer.creatorName,
      platformId,
    } as GetUserDto;

    const importRequest = await this.importRequestService.createWithTransaction(creatorUser, {
      typeId: importTypeId,
      warehouseId: warehouseTransfer.importWarehouseId,
      referenceCode: warehouseTransfer.code,
      note: warehouseTransfer.note,
      items: requestItems.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        uomId: item.uomId,
        uomName: item.uomName,
        lineItemId: item.lineItemId,
        requestedQuantity: item.requestedQuantity,
      })),
    });

    await this.importTransactionRepository.createImportTransaction({
      platformId,
      code: generateCode(COMMON_CONSTANT.IMPORT_REQUEST_CODE_PREFIX),
      requestId: importRequest.id,
      status: ImportTransactionStatus.DRAFT,
      creatorId: warehouseTransfer.creatorId,
      creatorName: warehouseTransfer.creatorName,
    }, exportTransactionItems);

    await this.warehouseTransferRepository.updateStatus(platformId, warehouseTransfer.id, status);
  }

  async getAmountToBeExported(platformId: number) {
    return this.prisma.kysely
      .selectFrom('warehouseServiceExportRequests as exportRequests')
      .innerJoin('warehouseServiceExportRequestItems as exportItems', 'exportRequests.id', 'exportItems.requestId')
      .select(({ fn }) => [
        'exportItems.productId as productId',
        'exportItems.productName as productName',
        'exportItems.sku as sku',
        'exportItems.uomId as uomId',
        'exportItems.uomName as uomName',
        'exportRequests.warehouseId as warehouseId',
        fn.sum(
          fn.coalesce(
            sql`(export_items.requested_quantity - export_items.exported_quantity)`.$castTo<number>(),
            sql<number>`0`,
          ),
        ).as('quantityToExport'),
      ])
      .where('exportRequests.platformId', '=', platformId)
      .where(() => sql`"export_requests"."status" = ANY(ARRAY['NEW', 'PARTIAL_OPEN']::"ExportRequestStatus"[])`)
      .where('exportRequests.isActive', '=', true)
      .groupBy(['exportItems.productId', 'exportItems.productName', 'exportItems.sku', 'exportItems.uomId', 'exportItems.uomName', 'exportRequests.warehouseId'])
      .execute();
  }
}
