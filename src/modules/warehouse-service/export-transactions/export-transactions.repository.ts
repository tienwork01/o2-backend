import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { ExportTransactionStatus, Prisma } from '@prisma/client';
import { OrderByDirectionExpression, sql } from 'kysely';
import moment from 'moment-timezone';

import { PrismaService } from '@n-database/prisma/prisma.service';
import { jsonObjectFrom } from 'kysely/helpers/postgres';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterExportTransactionsParams } from './dtos/filter-export-transactions.dto';
import { ExportTypeNames } from '../../../constants';

@Injectable()
export class ExportTransactionsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly prismaReplica: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async transaction(callback: (prisma: PrismaService) => Promise<any>) {
    return this.prisma.$transaction(callback);
  }

  private queryFilter(platformId: number, filter: FilterExportTransactionsParams, isExport: boolean = false) {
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

    const prisma = isExport ? this.prismaReplica : this.prisma;

    return prisma.kysely
      .selectFrom('warehouseServiceExportTransactions as transactions')
      .leftJoin(
        'warehouseServiceExportRequests as request',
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
            eb.selectFrom('warehouseServiceExportTransactionItems as items')
              .leftJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'items.barcodeId')
              .whereRef('items.transactionId', '=', 'transactions.id')
              .where('barcodes.sku', 'in', skus),
          )))
      .$if(!!from, (qb) =>
        qb.where('transactions.createdAt', '>=', from))
      .$if(!!to, (qb) => qb.where('transactions.createdAt', '<=', to));
  }

  async findExportTransactions(platformId: number, filter: FilterExportTransactionsParams) {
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
            .where('type.name', 'ilike', ExportTypeNames.WAREHOUSE_TRANSFER)
            .innerJoin('warehouseServiceCategories as importWarehouse', 'importWarehouse.id', 'warehouseTransfers.importWarehouseId')
            .select([
              'importWarehouse.id',
              'importWarehouse.name',
              'importWarehouse.color',
            ]),
        ).as('importWarehouse'),
        eb.selectFrom('warehouseServiceWarehouseTransfers as warehouseTransfers')
          .whereRef('warehouseTransfers.code', '=', 'request.referenceCode')
          .where('type.name', 'ilike', ExportTypeNames.WAREHOUSE_TRANSFER)
          .innerJoin('warehouseServiceCategories as importWarehouse', 'importWarehouse.id', 'warehouseTransfers.importWarehouseId')
          .select('importWarehouse.name')
          .as('importWarehouseName'),
      ])
      .groupBy([
        'transactions.id',
        'transactions.code',
        'request.code',
        'request.referenceCode',
        'warehouse.id',
        'type.id',
        'stockZone.id',
      ])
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
      .$if(sortBy === 'exportType' && !!sortDirection, (qb) =>
        qb.orderBy('typeName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'warehouse' && !!sortDirection, (qb) =>
        qb.orderBy('warehouseName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'stockZone' && !!sortDirection, (qb) =>
        qb.orderBy('stockZoneName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'status' && !!sortDirection, (qb) =>
        qb.orderBy('transactions.status', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'creator' && !!sortDirection, (qb) =>
        qb.orderBy('transactions.creatorName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'importWarehouse' && !!sortDirection, (qb) =>
        qb.orderBy('importWarehouseName', sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  async findExportTransactionById(platformId: number, id: number, include?: Prisma.WarehouseServiceExportTransactionInclude) {
    return this.prisma.warehouseServiceExportTransaction.findUnique({
      where: {
        id,
        platformId,
      },
      include,
    });
  }

  async checkUniqueExportTransaction(platformId: number, code: string) {
    const exportTransaction = await this.prisma.warehouseServiceExportTransaction.findFirst({
      where: {
        platformId,
        code,
      },
    });

    return !!exportTransaction;
  }

  count(platformId: number, filter: FilterExportTransactionsParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<number>('transactions.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async export(platformId: number, filter: FilterExportTransactionsParams) {
    const { limit, offset } = filter;
    if (filter.from) filter.from = new Date(filter.from);
    if (filter.to) filter.to = new Date(filter.to);

    return this.queryFilter(platformId, filter, true)
      .leftJoin('warehouseServiceExportTransactionItems as items', 'items.transactionId', 'transactions.id')
      .leftJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'items.barcodeId')
      .select(['items.id as exportTransactionItemId', 'transactions.id as exportTransactionId', 'transactions.code', 'request.code as requestCode', 'request.referenceCode as requestReferenceCode',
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

  createExportTransaction(
    exportTransaction: Prisma.WarehouseServiceExportTransactionUncheckedCreateInput,
    exportTransactionItems: Prisma.WarehouseServiceExportTransactionItemCreateManyTransactionInput[],
  ) {
    return this.txHost.tx.warehouseServiceExportTransaction.create({
      data: {
        ...exportTransaction,
        ...(exportTransactionItems?.length ? {
          warehouseServiceExportTransactionItems: {
            create: exportTransactionItems,
          },
        } : {}),
      },
    });
  }

  async findByCode(
    platformId: number,
    code: string,
  ) {
    return this.prisma.warehouseServiceExportTransaction.findFirst({
      where: {
        platformId,
        code,
      },
    });
  }

  async cancelExportTransaction(platformId: number, id: number) {
    return this.txHost.tx.warehouseServiceExportTransaction.update({
      where: { platformId, id },
      data: { status: ExportTransactionStatus.CANCELED },
    });
  }

  async cancelDraftExportTransaction(platformId: number, requestId: number) {
    return this.txHost.tx.warehouseServiceExportTransaction.updateMany({
      where: {
        platformId,
        requestId,
        status: ExportTransactionStatus.DRAFT,
      },
      data: { status: ExportTransactionStatus.CANCELED },
    });
  }

  async deleteExportTransactionById(platformId: number, id: number) {
    return this.txHost.tx.warehouseServiceExportTransaction.delete({
      where: {
        platformId,
        id,
      },
    });
  }

  async updateExportTransaction(platformId: number, id: number, data: Prisma.WarehouseServiceExportTransactionUncheckedUpdateInput) {
    return this.txHost.tx.warehouseServiceExportTransaction.update({
      where: {
        platformId,
        id,
      },
      data,
    });
  }

  async getAmountOfProductExportedSkinCare(platformId: number, from: string, to: string) {
    return this.prisma.kysely
      .selectFrom('warehouseServiceExportTransactions as wset')
      .leftJoin('warehouseServiceExportTransactionItems as wseti', 'wseti.transactionId', 'wset.id')
      .leftJoin('warehouseServiceExportRequests as wser', 'wser.id', 'wset.requestId')
      .leftJoin('warehouseServiceBarcodes as wsb', 'wsb.id', 'wseti.barcodeId')
      .leftJoin('warehouseServiceCategories as warehouse', 'warehouse.id', 'wser.warehouseId')
      .leftJoin('warehouseServiceCategories as type', 'type.id', 'wser.typeId')
      .where('wset.platformId', '=', platformId)
      .where('type.name', '=', ExportTypeNames.SKIN_CARE)
      .where(sql<string>`CAST(wset.status AS TEXT)`, '=', ExportTransactionStatus.DONE)
      .where('wset.createdAt', '>=', moment(from).toDate())
      .where('wset.createdAt', '<=', moment(to).toDate())
      .select(({ fn }) => [
        'warehouse.id as warehouseId',
        'wsb.productId as productId',
        fn.sum('wseti.quantity').as('exportedSkinCareQuantity'),
      ])
      .groupBy(['warehouse.id', 'wsb.productId'])
      .execute();
  }
}
