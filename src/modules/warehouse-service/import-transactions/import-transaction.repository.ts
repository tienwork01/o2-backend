import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import {
  ImportTransactionStatus,
  Prisma,
} from '@prisma/client';
import { OrderByDirectionExpression, sql } from 'kysely';

import { PrismaService } from '@n-database/prisma/prisma.service';
import { jsonObjectFrom } from 'kysely/helpers/postgres';
import { ImportTypeNames } from '@n-constants';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterImportTransactionParams } from './dto/filter-import-transaction.dto';

@Injectable()
export class ImportTransactionRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async transaction(callback: (prisma: PrismaService) => Promise<any>) {
    return this.prismaService.$transaction(callback);
  }

  private queryFilter(platformId: number, filter: FilterImportTransactionParams, isExport: boolean = false) {
    const {
      search,
      typeIds,
      warehouseIds,
      stockZoneIds,
      statuses,
      creatorIds,
      from,
      to,
      skus,
    } = filter;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;

    return prisma.kysely
      .selectFrom('warehouseServiceImportTransactions as transactions')
      .leftJoin(
        'warehouseServiceImportRequests as request',
        'request.id',
        'transactions.requestId',
      )
      .leftJoin(
        'warehouseServiceCategories as type',
        'type.id',
        'request.typeId',
      )
      .leftJoin(
        'warehouseServiceCategories as warehouse',
        'warehouse.id',
        'request.warehouseId',
      )
      .leftJoin(
        'warehouseServiceCategories as stockZone',
        'stockZone.id',
        'transactions.stockZoneId',
      )
      .where('transactions.platformId', '=', platformId)
      .where('transactions.isActive', 'is', true)
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('transactions.code', 'ilike', `%${search}%`),
          eb('request.code', 'ilike', `%${search}%`),
          eb('request.referenceCode', 'ilike', `%${search}%`),
        ])))
      .$if(!!typeIds && typeIds.length > 0, (qb) => qb.where('request.typeId', 'in', typeIds))
      .$if(!!warehouseIds && warehouseIds.length > 0, (qb) =>
        qb.where('request.warehouseId', 'in', warehouseIds))
      .$if(!!stockZoneIds && stockZoneIds.length > 0, (qb) =>
        qb.where('transactions.stockZoneId', 'in', stockZoneIds))
      .$if(!!statuses && statuses.length > 0, (qb) => qb.where(sql<string>`CAST(transactions.status AS TEXT)`, 'in', statuses))
      .$if(!!creatorIds && creatorIds.length > 0, (qb) =>
        qb.where('transactions.creatorId', 'in', creatorIds))
      .$if(!!skus && skus.length > 0, (qb) =>
        qb.where((eb) =>
          eb.exists(
            eb.selectFrom('warehouseServiceImportTransactionItems as items')
              .leftJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'items.barcodeId')
              .whereRef('items.transactionId', '=', 'transactions.id')
              .where('barcodes.sku', 'in', skus),
          )))
      .$if(!!from, (qb) =>
        qb.where('transactions.createdAt', '>=', from))
      .$if(!!to, (qb) => qb.where('transactions.createdAt', '<=', to));
  }

  async findAll(platformId: number, filter: FilterImportTransactionParams) {
    const {
      sortBy,
      sortDirection,
      page,
      pageSize,
    } = filter;

    return this.queryFilter(platformId, filter)
      .select(['transactions.id', 'transactions.code', 'request.code as requestCode', 'request.referenceCode as requestReferenceCode',
        'type.id as typeId', 'type.name as typeName', 'type.color as typeColor',
        'warehouse.id as warehouseId', 'warehouse.name as warehouseName', 'warehouse.color as warehouseColor', 'stockZone.id as stockZoneId',
        'stockZone.id as stockZoneId', 'stockZone.name as stockZoneName', 'stockZone.color as stockZoneColor',
        'transactions.status', 'transactions.createdAt', 'transactions.creatorName', 'transactions.creatorId',
      ])
      .select((eb) => [
        jsonObjectFrom(
          eb.selectFrom('warehouseServiceWarehouseTransfers as warehouseTransfers')
            .whereRef('warehouseTransfers.code', '=', 'request.referenceCode')
            .where('type.name', 'ilike', ImportTypeNames.WAREHOUSE_TRANSFER)
            .innerJoin('warehouseServiceCategories as exportWarehouse', 'exportWarehouse.id', 'warehouseTransfers.exportWarehouseId')
            .select([
              'exportWarehouse.id',
              'exportWarehouse.name',
              'exportWarehouse.color',
            ]),
        ).as('exportWarehouse'),
        eb.selectFrom('warehouseServiceWarehouseTransfers as warehouseTransfers')
          .whereRef('warehouseTransfers.code', '=', 'request.referenceCode')
          .where('type.name', 'ilike', ImportTypeNames.WAREHOUSE_TRANSFER)
          .innerJoin('warehouseServiceCategories as exportWarehouse', 'exportWarehouse.id', 'warehouseTransfers.exportWarehouseId')
          .select('exportWarehouse.name')
          .as('exportWarehouseName'),
      ])
      // .groupBy([
      //   'transactions.id',
      //   'transactions.code',
      //   'request.code',
      //   'warehouse.id',
      //   'type.id',
      //   'stockZone.id',
      // ])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      // Sort
      .$if(sortBy === 'createdAt' && !!sortDirection, (qb) =>
        qb.orderBy('transactions.createdAt', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'code' && !!sortDirection, (qb) =>
        qb.orderBy('transactions.code', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'requestCode' && !!sortDirection, (qb) =>
        qb.orderBy('requestCode', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'requestReferenceCode' && !!sortDirection, (qb) =>
        qb.orderBy('requestReferenceCode', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'importType' && !!sortDirection, (qb) =>
        qb.orderBy('typeName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'warehouse' && !!sortDirection, (qb) =>
        qb.orderBy('warehouseName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'stockZone' && !!sortDirection, (qb) =>
        qb.orderBy('stockZoneName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'status' && !!sortDirection, (qb) =>
        qb.orderBy('transactions.status', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'creator' && !!sortDirection, (qb) =>
        qb.orderBy('transactions.creatorName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'exportWarehouse' && !!sortDirection, (qb) =>
        qb.orderBy('exportWarehouseName', sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  count(platformId: number, filter: FilterImportTransactionParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<number>('transactions.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findByCode(platformId: number, code: string) {
    return this.prismaService.warehouseServiceImportTransaction.findFirst({
      where: { platformId, code },
    });
  }

  async createImportTransaction(
    importTransaction: Prisma.WarehouseServiceImportTransactionUncheckedCreateInput,
    importTransactionItems: Prisma.WarehouseServiceImportTransactionItemCreateManyTransactionInput[],
  ) {
    return this.txHost.tx.warehouseServiceImportTransaction.create({
      data: {
        ...importTransaction,
        items: {
          create: importTransactionItems,
        },
      },
    });
  }

  async export(platformId: number, filter: FilterImportTransactionParams) {
    const { limit, offset } = filter;
    if (filter.from) filter.from = new Date(filter.from);
    if (filter.to) filter.to = new Date(filter.to);

    return this.queryFilter(platformId, filter, true)
      .leftJoin('warehouseServiceImportTransactionItems as items', 'items.transactionId', 'transactions.id')
      .leftJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'items.barcodeId')
      .select(['items.id as importTransactionItemId', 'transactions.id as importTransactionId', 'transactions.code', 'request.code as requestCode', 'request.referenceCode as requestReferenceCode',
        'warehouse.name as warehouseName', 'stockZone.name as stockZoneName', 'type.name as typeName',
        'transactions.note', 'transactions.status', 'transactions.createdAt', 'transactions.updatedAt', 'transactions.creatorName',
        'barcodes.sku', 'barcodes.productName', 'barcodes.uomName', 'barcodes.barcode', 'items.quantity',
        'barcodes.lotNumber', 'barcodes.mfgDate', 'barcodes.expDate',
      ])
      // pagination
      .$if(!!limit, (qb) =>
        qb.limit(limit))
      .$if(offset >= 0, (qb) =>
        qb.offset(offset))
      .execute();
  }

  async findById(platformId: number, id: number, include?: Prisma.WarehouseServiceImportTransactionInclude) {
    return this.prismaService.warehouseServiceImportTransaction.findUnique({
      where: {
        id,
        platformId,
      },
      include,
    });
  }

  async cancelDraftImportTransaction(platformId: number, requestId: number) {
    return this.txHost.tx.warehouseServiceImportTransaction.updateMany({
      where: {
        platformId,
        requestId,
        status: ImportTransactionStatus.DRAFT,
      },
      data: { status: ImportTransactionStatus.CANCELED },
    });
  }

  async deleteById(platformId: number, id: number) {
    return this.txHost.tx.warehouseServiceImportTransaction.delete({
      where: {
        id,
        platformId,
      },
    });
  }

  async cancel(platformId: number, id: number) {
    return this.txHost.tx.warehouseServiceImportTransaction.update({
      where: { platformId, id },
      data: { status: ImportTransactionStatus.CANCELED },
    });
  }

  async update(platformId: number, id: number, data: Prisma.WarehouseServiceImportTransactionUncheckedUpdateInput) {
    return this.txHost.tx.warehouseServiceImportTransaction.update({
      where: {
        platformId,
        id,
      },
      data,
    });
  }
}
