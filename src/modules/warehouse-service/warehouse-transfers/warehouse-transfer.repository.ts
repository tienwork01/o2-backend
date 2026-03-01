import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { WarehouseTransferStatus, Prisma } from '@prisma/client';
import { OrderByDirectionExpression, sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterWarehouseTransferParams } from './dto/filter-warehouse-transfers.dto';

@Injectable()
export class WarehouseTransferRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async create(
    order: Prisma.WarehouseServiceWarehouseTransferUncheckedCreateInput,
    items: Prisma.WarehouseServiceWarehouseTransferItemCreateManyWarehouseTransferInput[],
  ) {
    return this.txHost.tx.warehouseServiceWarehouseTransfer.create({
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
  }

  private queryFilter(platformId: number, filter: FilterWarehouseTransferParams, isExport: boolean = false) {
    const {
      search,
      exportWarehouseIds = [],
      importWarehouseIds = [],
      statuses = [],
      creatorIds = [],
      from,
      to,
      skus = [],
    } = filter;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    let query = prisma.kysely
      .selectFrom('warehouseServiceWarehouseTransfers as transfers')
      .leftJoin(
        'warehouseServiceCategories as exportWarehouse',
        'exportWarehouse.id',
        'transfers.exportWarehouseId',
      )
      .leftJoin(
        'warehouseServiceCategories as importWarehouse',
        'importWarehouse.id',
        'transfers.importWarehouseId',
      )
      .where('transfers.platformId', '=', platformId);

    if (filter.search) {
      query = query.where('transfers.code', 'ilike', `%${search}%`);
    }

    if (exportWarehouseIds.length > 0) {
      query = query.where('transfers.exportWarehouseId', 'in', exportWarehouseIds);
    }

    if (importWarehouseIds.length > 0) {
      query = query.where('transfers.importWarehouseId', 'in', importWarehouseIds);
    }

    if (statuses.length > 0) {
      query = query.where(sql<string>`CAST(transfers.status AS TEXT)`, 'in', statuses);
    }

    if (creatorIds.length > 0) {
      query = query.where('transfers.creatorId', 'in', creatorIds);
    }

    if (from) {
      query = query.where('transfers.createdAt', '>=', from);
    }

    if (to) {
      query = query.where('transfers.createdAt', '<=', to);
    }

    if (!!skus && skus.length > 0) {
      query = query.where((eb) =>
        eb.exists(
          eb.selectFrom('warehouseServiceWarehouseTransferItems as items')
            .whereRef('items.requestId', '=', 'transfers.id')
            .where('items.sku', 'in', skus),
        ));
    }

    return query;
  }

  async findAll(platformId: number, filter: FilterWarehouseTransferParams) {
    const {
      sortBy,
      sortDirection,
      page,
      pageSize,
    } = filter;

    let findWarehouseTransfersQuery = this.queryFilter(platformId, filter)
      .selectAll('transfers')
      .select([
        'exportWarehouse.name as exportWarehouseName',
        'exportWarehouse.color as exportWarehouseColor',
        'importWarehouse.name as importWarehouseName',
        'importWarehouse.color as importWarehouseColor',
      ])
      // pagination
      .limit(pageSize)
      .offset(pageSize * (page - 1))
      // Sort
      .$if(sortBy === 'code' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.code', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'exportWarehouse' && !!sortDirection, (qb) =>
        qb.orderBy('exportWarehouse.id', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'importWarehouse' && !!sortDirection, (qb) =>
        qb.orderBy('importWarehouse.id', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'status' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.status', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'creator' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.creatorName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'createdAt' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.createdAt', sortDirection as OrderByDirectionExpression));

    if (!sortBy && !sortDirection) {
      findWarehouseTransfersQuery = findWarehouseTransfersQuery.orderBy('createdAt', 'desc');
    }

    return findWarehouseTransfersQuery.execute();
  }

  count(platformId: number, filter: FilterWarehouseTransferParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('transfers.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async updateStatus(platformId: number, id: number, status: WarehouseTransferStatus) {
    return this.prismaService.warehouseServiceWarehouseTransfer.update({
      where: { id, platformId },
      data: {
        status,
      },
    });
  }

  async cancel(platformId: number, WarehouseTransferId: number) {
    return this.prismaService.warehouseServiceWarehouseTransfer.update({
      where: {
        id: WarehouseTransferId,
        platformId,
        status: {
          in: [WarehouseTransferStatus.NEW, WarehouseTransferStatus.DRAFT],
        },
      },
      data: {
        status: WarehouseTransferStatus.CANCELED,
      },
    });
  }

  async findById(platformId: number, id: number, include?: Prisma.WarehouseServiceWarehouseTransferInclude) {
    return this.prismaService.warehouseServiceWarehouseTransfer.findUnique({
      where: { id, platformId },
      include,
    });
  }

  async findByCode(
    platformId: number,
    code: string,
  ) {
    return this.prismaService.warehouseServiceWarehouseTransfer.findFirst({
      where: {
        platformId,
        code,
      },
      include: {
        importWarehouse: true,
        exportWarehouse: true,
      },
    });
  }

  async export(platformId: number, filter: FilterWarehouseTransferParams) {
    return this.queryFilter(platformId, filter, true)
      .select([
        'transfers.id as WarehousetransferId',
      ])
      .selectAll('transfers')
      .select([
        'exportWarehouse.name as exportWarehouseName',
        'exportWarehouse.color as exportWarehouseColor',
        'importWarehouse.name as importWarehouseName',
        'importWarehouse.color as importWarehouseColor',
      ])
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('warehouseServiceWarehouseTransferItems as items')
            .whereRef('transfers.id', '=', 'items.requestId')
            .select([
              'items.id',
              'items.productId',
              'items.productName',
              'items.sku',
              'items.uomId',
              'items.uomName',
              'items.requestedQuantity',
              'items.exportedQuantity',
              'items.importedQuantity',
            ]),
        ).$notNull().as('items'),
      ])
      .execute();
  }

  async update(platformId: number, id: number, data: Prisma.WarehouseServiceWarehouseTransferUncheckedUpdateInput) {
    return this.txHost.tx.warehouseServiceWarehouseTransfer.update({
      where: {
        platformId,
        id,
      },
      data,
    });
  }

  async findPhysicalQuantityBySkus(platformId: number, skus: string[]) {
    const query = await this.prismaService.warehouseServiceProductStock.findMany({
      where: {
        sku: {
          in: skus,
        },
        platformId,
      },
      select: {
        sku: true,
        warehouseId: true,
        physicalQuantity: true,
      },
    });

    return query;
  }
}
