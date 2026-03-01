import { COMMON_CONSTANT, Errors, ImportTypeNames } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { BaseException } from '@n-exceptions';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  ImportRequestStatus, OrderStatus, OrderType, Prisma, PurchasingOrderStatus, WarehouseTransferStatus,
} from '@prisma/client';
import { sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { firstValueFrom } from 'rxjs';
import { UpdateOrderStatusRequest } from '@n-protos/gen/src/protos/order-services_pb';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { UpdatePurchasingOrderStatusRequest, GetPurchasingOrderByCodeRequest, GetPurchasingOrderByCodeResponse } from '@n-protos/gen/src/protos/purchasing-services_pb';
import { CreateImportRequestItemParams } from '../import-request-items/dto/create-import-request-item.dto';
import { WarehouseTransferRepository } from '../warehouse-transfers/warehouse-transfer.repository';
import { FilterImportRequestParams } from './dto/filter-import-requests.dto';
import { UpdateImportRequestParams } from './dto/update-import-request.dto';

type CreatorParams = {
  platformId: number;
  creatorId: number,
  creatorName: string,
};

type IInterTransfer = {
  requestType: string,
};

type IRequest = { requestId: number, requestItemCount: number };

@Injectable()
export class ImportRequestRepository implements OnModuleInit {
  private orderClient;

  private purchasingClient;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly warehouseTransferRepository: WarehouseTransferRepository,
    @Inject('ORDER') private readonly orderGrpc: ClientGrpc,
    @Inject('PURCHASING') private readonly purchasingGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.orderClient = this.orderGrpc.getService('OrderServices');
    this.purchasingClient = this.purchasingGrpc.getService('PurchasingServices');
  }

  async create(
    order: Prisma.WarehouseServiceImportRequestUncheckedCreateInput,
    items: (CreateImportRequestItemParams & CreatorParams)[],
  ) {
    return this.txHost.tx.warehouseServiceImportRequest.create({
      data: {
        ...order,
        items: {
          createMany: {
            data: items,
          },
        },
      },
    });
  }

  private queryFilter(platformId: number, filter: FilterImportRequestParams, isExport: boolean = false) {
    const {
      search,
      typeIds = [],
      warehouseIds = [],
      statuses = [],
      creatorIds = [],
      isActive,
      from,
      to,
      skus = [],
    } = filter;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    let query = prisma.kysely
      .selectFrom('warehouseServiceImportRequests as requests')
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
      .where('requests.isActive', '=', true);

    if (filter.search) {
      query = query.where((eb) => eb.or([
        eb('requests.code', 'ilike', `%${search}%`),
        eb('requests.referenceCode', 'ilike', `%${search}%`),
      ]));
    }

    if (typeIds.length > 0) {
      query = query.where('requests.typeId', 'in', typeIds);
    }

    if (warehouseIds.length > 0) {
      query = query.where('requests.warehouseId', 'in', warehouseIds);
    }

    if (statuses.length > 0) {
      query = query.where(sql<string>`CAST(requests.status AS TEXT)`, 'in', statuses);
    }

    if (creatorIds.length > 0) {
      query = query.where('requests.creatorId', 'in', creatorIds);
    }

    if (isActive === true || isActive === false) {
      query = query.where(sql<string>`CAST(requests.status AS TEXT)`, isActive ? '!=' : '=', ImportRequestStatus.CANCELED);
    }

    if (from) {
      query = query.where('requests.createdAt', '>=', from);
    }

    if (to) {
      query = query.where('requests.createdAt', '<=', to);
    }

    if (skus.length > 0) {
      query = query
        .where((eb) =>
          eb.exists(
            eb.selectFrom('warehouseServiceImportRequestItems as reqItems')
              .whereRef('reqItems.requestId', '=', 'requests.id')
              .where('reqItems.sku', 'in', skus),
          ));
    }

    return query;
  }

  async findImportRequests(platformId: number, filter: FilterImportRequestParams) {
    const {
      sortBy,
      sortDirection,
      page = COMMON_CONSTANT.DEFAULT_PAGE,
      pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE,
    } = filter;

    let findImportRequestsQuery = this.queryFilter(platformId, filter)
      .leftJoin(
        'warehouseServiceImportRequestItems as items',
        'items.requestId',
        'requests.id',
      )
      .select(({ fn }) => [
        'requests.id',
        'requests.code',
        'requests.referenceCode',
        fn.count<bigint>('items.sku').distinct().as('skuQuantity'),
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
      .leftJoin('warehouseServiceWarehouseTransfers as warehouseTransfer', 'warehouseTransfer.code', 'requests.referenceCode')
      .leftJoin('warehouseServiceCategories as exportWarehouse', 'exportWarehouse.id', 'warehouseTransfer.exportWarehouseId')
      // .selectAll('warehouseTransfer')
      .select([
        'exportWarehouse.id as exportWarehouseId',
        'exportWarehouse.name as exportWarehouseName',
        'exportWarehouse.color as exportWarehouseColor',
      ])
      .groupBy([
        'requests.id',
        'warehouse.id',
        'type.id',
        'exportWarehouse.id',
        'warehouseTransfer.id',
      ])
      // pagination
      .limit(pageSize)
      .offset(pageSize * (page - 1));
    // Sort
    if (sortBy === 'code' && !!sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('requests.code', sortDirection);
    }

    if (sortBy === 'referenceCode' && !!sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('requests.referenceCode', sortDirection);
    }

    if (sortBy === 'importType' && !!sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('typeName', sortDirection);
    }

    if (sortBy === 'warehouse' && !!sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('warehouseName', sortDirection);
    }

    if (sortBy === 'exportWarehouse' && !!sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('exportWarehouseName', sortDirection);
    }

    if (sortBy === 'status' && !!sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('requests.status', sortDirection);
    }

    if (sortBy === 'createdAt' && !!sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('requests.createdAt', sortDirection);
    }

    if (sortBy === 'creator' && !!sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('requests.creatorName', sortDirection);
    }

    if (!sortBy && !sortDirection) {
      findImportRequestsQuery = findImportRequestsQuery.orderBy('requests.createdAt', 'desc');
    }

    return findImportRequestsQuery.execute();
  }

  count(platformId: number, filter: FilterImportRequestParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('requests.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async export(platformId: number, filter: FilterImportRequestParams) {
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
      // select items
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('warehouseServiceImportRequestItems as items')
            .whereRef('requests.id', '=', 'items.requestId')
            .select([
              'items.id',
              'items.productName as name',
              'items.sku',
              'items.uomName as unit',
              'items.requestedQuantity',
              'items.importedQuantity',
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

  async findImportRequestById(platformId: number, id: number, include?: Prisma.WarehouseServiceImportRequestInclude) {
    return this.prismaService.warehouseServiceImportRequest.findUnique({
      where: { platformId, id },
      include,
    });
  }

  async findByReferenceCode(
    platformId: number,
    referenceCode: string,
    include?: Prisma.WarehouseServiceImportRequestInclude,
  ) {
    return this.prismaService.warehouseServiceImportRequest.findFirst({
      where: {
        platformId,
        referenceCode,
      },
      include,
    });
  }

  async close(platformId: number, importRequestId: number) {
    const result = await this.prismaService.warehouseServiceImportRequest.update({
      where: { id: importRequestId, status: ImportRequestStatus.PARTIAL_OPEN, platformId },
      data: {
        status: ImportRequestStatus.PARTIAL_CLOSED,
      },
    });

    const updateOrderStatusRequest = new UpdatePurchasingOrderStatusRequest({
      platformId: result.platformId,
      code: result.referenceCode,
      status: PurchasingOrderStatus.PARTIAL_IMPORTED_CLOSED,
    });

    const updateOrderStatus = this.purchasingClient.updatePurchasingOrderStatus(updateOrderStatusRequest);

    try {
      await firstValueFrom(updateOrderStatus);
    } catch {
      throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_FAILED_TO_UPDATE);
    }

    return result;
  }

  async cancel(platformId: number, importRequestId: number) {
    return this.txHost.tx.warehouseServiceImportRequest.update({
      where: { id: importRequestId, status: ImportRequestStatus.NEW, platformId },
      data: {
        status: ImportRequestStatus.CANCELED,
      },
    });
  }

  async deleteById(platformId: number, importRequestId: number) {
    return this.prismaService.warehouseServiceImportRequest.delete({
      where: { id: importRequestId, platformId },
      include: {
        items: true,
      },
    });
  }

  async clone(
    data: UpdateImportRequestParams,
  ) {
    const {
      importRequestId, platformId, code, creatorId, creatorName,
    } = data;

    const result = await this.prismaService.$transaction(async (trx) => {
      const importRequest = await trx.warehouseServiceImportRequest.findUnique({
        where: { id: importRequestId, platformId },
        include: {
          items: true,
        },
      });

      const importRequestData: Prisma.WarehouseServiceImportRequestUncheckedCreateInput = {
        platformId: importRequest.platformId,
        code,
        referenceCode: importRequest.referenceCode,
        warehouseId: importRequest.warehouseId,
        typeId: importRequest.typeId,
        note: importRequest.note,
        status: ImportRequestStatus.NEW,
        creatorId,
        creatorName,
      };

      const items = importRequest.items.map((each) => {
        const { id, requestId, ...item } = each;
        return {
          ...item, importedQuantity: 0, creatorId, creatorName,
        };
      });

      const clonedRequest = await trx.warehouseServiceImportRequest.create({
        data: {
          ...importRequestData,
          items: {
            createMany: {
              data: items,
            },
          },
        },
      });

      return clonedRequest;
    });

    return result;
  }

  async findByCode(
    platformId: number,
    code: string,
  ) {
    return this.prismaService.warehouseServiceImportRequest.findFirst({
      where: {
        platformId,
        code,
      },
    });
  }

  async updateStatusByRequestId(
    platformId: number,
    request: IRequest,
    interTransfer: IInterTransfer,
  ) {
    const { requestId, requestItemCount } = request;
    const { requestType } = interTransfer;

    const importRequestItems = await this.txHost.tx.$queryRaw`
      SELECT CAST(COUNT(*) AS INTEGER) FROM warehouse_service_import_request_items WHERE 
        platform_id = ${platformId} AND
        request_id = ${requestId} AND
        requested_quantity = imported_quantity
    `;

    // Check if all items in import request are imported
    const importRequestStatus = requestItemCount === importRequestItems[0].count ?
      ImportRequestStatus.DONE : ImportRequestStatus.PARTIAL_OPEN;

    const importRequest = await this.txHost.tx.warehouseServiceImportRequest.findUnique({
      where: { id: requestId, platformId },
    });

    //  Update import request status
    return this.txHost.withTransaction(async () => {
      await this.txHost.tx.warehouseServiceImportRequest.update({
        where: { id: requestId },
        data: { status: importRequestStatus },
      });

      // if import request is done, update order status`
      if (importRequestStatus === ImportRequestStatus.DONE) {
        switch (requestType) {
          case ImportTypeNames.RETURNED_ORDER: {
            if (
              importRequest.referenceCode &&
              importRequest.referenceCode.startsWith(OrderType.SOR)
            ) {
              const updateOrderStatusRequest = new UpdateOrderStatusRequest({
                platformId,
                orderCode: importRequest.referenceCode,
                status: OrderStatus.IMPORTED,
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
          default: {
            break;
          }
        }
      }

      if (requestType === ImportTypeNames.WAREHOUSE_TRANSFER) {
        await this.txHost.tx.$queryRaw`
          UPDATE warehouse_service_warehouse_transfer_items AS wti
          SET imported_quantity = (
              SELECT COALESCE(SUM(eri.imported_quantity), 0)
              FROM warehouse_service_import_requests AS er
              JOIN warehouse_service_import_request_items AS eri ON er.id = eri.request_id
              WHERE er.reference_code = (
                  SELECT wt.code
                  FROM warehouse_service_warehouse_transfers AS wt
                  WHERE wt.id = wti.request_id
              )
              AND er.status != 'CANCELED'
              AND eri.product_id = wti.product_id
              AND eri.line_item_id = wti.item_line_id
          )
          WHERE EXISTS (
              SELECT 1
              FROM warehouse_service_warehouse_transfers AS wt
              JOIN warehouse_service_import_requests AS er ON wt.code = er.reference_code
              WHERE wt.id = wti.request_id
              AND er.status != 'CANCELED'
              AND wt.code = ${importRequest.referenceCode}
          )`;

        const status = await this.txHost.tx.$queryRaw<{ status: WarehouseTransferStatus }[]>`
          WITH item_stats AS (
            SELECT
              COUNT(*) as total_items,
              COUNT(CASE WHEN requested_quantity = imported_quantity THEN 1 END) as done_count,
              COUNT(CASE WHEN requested_quantity > exported_quantity THEN 1 END) as exporting_count,
              COUNT(CASE WHEN requested_quantity = exported_quantity
                        AND imported_quantity = 0 THEN 1 END) as wait_import_count,
              COUNT(CASE WHEN requested_quantity = exported_quantity
                        AND requested_quantity > imported_quantity THEN 1 END) as importing_count
            FROM warehouse_service_warehouse_transfer_items wswti
            JOIN warehouse_service_warehouse_transfers wswt
              ON wswti.request_id = wswt.id
            WHERE wswt.platform_id = ${platformId}
              AND wswt.code = ${importRequest.referenceCode}
          )
          SELECT 
            CASE 
              WHEN done_count = total_items THEN 'DONE'
              WHEN exporting_count > 0 THEN 'EXPORTING'
              WHEN wait_import_count > 0 THEN 'WAIT_FOR_IMPORT'
              WHEN importing_count > 0 THEN 'IMPORTING'
            END as status
          FROM item_stats;
        `;

        const warehouseTransfer = await this.warehouseTransferRepository.findByCode(platformId, importRequest.referenceCode);

        await this.warehouseTransferRepository.updateStatus(platformId, warehouseTransfer.id, status?.[0].status);
      }

      if (requestType === ImportTypeNames.FROM_SUPPLIER && importRequest.referenceCode) {
        const orderRequest = new GetPurchasingOrderByCodeRequest({
          platformId,
          code: importRequest.referenceCode,
        });

        const orderBody = this.purchasingClient.getPurchasingOrderByCode(orderRequest);

        const { order } = new GetPurchasingOrderByCodeResponse(
          await firstValueFrom(orderBody),
        );

        if (order) {
          let status: PurchasingOrderStatus;

          if (importRequestStatus === ImportRequestStatus.DONE) {
            status = PurchasingOrderStatus.IMPORTED;
          } else {
            status = PurchasingOrderStatus.PARTIAL_IMPORTED_OPEN;
          }

          const updateOrderStatusRequest = new UpdatePurchasingOrderStatusRequest({
            platformId,
            code: importRequest.referenceCode,
            status,
          });

          const updateOrderStatus = this.purchasingClient.updatePurchasingOrderStatus(updateOrderStatusRequest);

          try {
            await firstValueFrom(updateOrderStatus);
          } catch {
            throw new BaseException(Errors.PURCHASING.ORDER.ORDER_STATUS_FAILED_TO_UPDATE);
          }
        }
      }
    });
  }

  async getAmountToBeImported(platformId: number) {
    return this.prismaService.kysely.selectFrom('warehouseServiceImportRequests as importRequests')
      .innerJoin('warehouseServiceImportRequestItems as importItems', 'importRequests.id', 'importItems.requestId')
      .select(({ fn }) => [
        'importItems.productId as productId',
        'importItems.productName as productName',
        'importItems.sku as sku',
        'importItems.uomId as uomId',
        'importItems.uomName as uomName',
        'importRequests.warehouseId as warehouseId',
        fn.sum(
          fn.coalesce(
            sql`(import_items.requested_quantity - import_items.imported_quantity)`.$castTo<number>(),
            sql<number>`0`,
          ),
        ).as('quantityToImport'),
      ])
      .where('importRequests.platformId', '=', platformId)
      .where(() => sql`"import_requests"."status" = ANY(ARRAY['NEW', 'PARTIAL_OPEN']::"ImportRequestStatus"[])`)
      .where('importRequests.isActive', '=', true)
      .groupBy(['importItems.productId', 'importItems.productName', 'importItems.sku', 'importItems.uomId', 'importItems.uomName', 'importRequests.warehouseId'])
      .execute();
  }
}
