import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterZoneTransferParams } from './dto/filter-zone-transfer.dto';
import { CreateZoneTransferItemParams } from '../zone-transfer-item/dto/create-zone-transfer-item.dto';

@Injectable()
export class ZoneTransferRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  private queryFilter(platformId: number, filter: FilterZoneTransferParams, isExport: boolean = false) {
    const {
      search,
      exportedZoneIds = [],
      importedZoneIds = [],
      warehouseIds = [],
      creatorIds = [],
      skus = [],
      from,
      to,
    } = filter;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    return prisma.kysely
      .selectFrom('warehouseServiceZoneTransfers as transfers')
      .leftJoin(
        'warehouseServiceCategories as exportedZone',
        'exportedZone.id',
        'transfers.exportedZoneId',
      )
      .leftJoin(
        'warehouseServiceCategories as importedZone',
        'importedZone.id',
        'transfers.importedZoneId',
      )
      .leftJoin(
        'warehouseServiceCategories as warehouse',
        'warehouse.id',
        'transfers.warehouseId',
      )
      .where('transfers.platformId', '=', platformId)
      .$if(!!search, (qb) => qb.where('transfers.code', 'ilike', `%${search}%`))
      .$if(!!exportedZoneIds.length, (qb) => qb.where('transfers.exportedZoneId', 'in', exportedZoneIds))
      .$if(!!importedZoneIds.length, (qb) => qb.where('transfers.importedZoneId', 'in', importedZoneIds))
      .$if(!!warehouseIds.length, (qb) => qb.where('transfers.warehouseId', 'in', warehouseIds))
      .$if(!!creatorIds.length, (qb) => qb.where('transfers.creatorId', 'in', creatorIds))
      .$if(!!from, (qb) => qb.where('transfers.createdAt', '>=', from))
      .$if(!!to, (qb) => qb.where('transfers.createdAt', '<=', to))
      .$if(!!skus.length, (qb) => qb.where((eb) =>
        eb.exists(
          eb.selectFrom('warehouseServiceZoneTransferItems as items')
            .whereRef('items.requestId', '=', 'transfers.id')
            .where('items.sku', 'in', skus),
        )));
  }

  async findAll(platformId: number, filter: FilterZoneTransferParams) {
    const {
      sortBy,
      sortDirection,
      page,
      pageSize,
    } = filter;

    return this.queryFilter(platformId, filter)
      .selectAll('transfers')
      .select([
        'exportedZone.name as exportedZoneName',
        'exportedZone.color as exportedZoneColor',
        'importedZone.name as importedZoneName',
        'importedZone.color as importedZoneColor',
        'warehouse.name as warehouseName',
        'warehouse.color as warehouseColor',
      ])
      // pagination
      .limit(pageSize)
      .offset(pageSize * (page - 1))
      // Sort
      .$if(sortBy === 'code' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.code', sortDirection))
      .$if(sortBy === 'warehouse' && !!sortDirection, (qb) =>
        qb.orderBy('warehouse.name', sortDirection))
      .$if(sortBy === 'importedZone' && !!sortDirection, (qb) =>
        qb.orderBy('importedZone.id', sortDirection))
      .$if(sortBy === 'exportedZone' && !!sortDirection, (qb) =>
        qb.orderBy('exportedZone.id', sortDirection))
      .$if(sortBy === 'status' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.status', sortDirection))
      .$if(sortBy === 'creatorName' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.creatorName', sortDirection))
      .$if(sortBy === 'createdAt' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.createdAt', sortDirection))
      .$if(!sortDirection && !sortBy, (qb) =>
        qb.orderBy('transfers.createdAt', 'desc'))
      .execute();
  }

  async export(platformId: number, filter: FilterZoneTransferParams) {
    const { sortBy, sortDirection } = filter;
    return this.queryFilter(platformId, filter, true)
      .selectAll('transfers')
      .select([
        'exportedZone.name as exportedZoneName',
        'exportedZone.color as exportedZoneColor',
        'importedZone.name as importedZoneName',
        'importedZone.color as importedZoneColor',
        'warehouse.name as warehouseName',
        'warehouse.color as warehouseColor',
      ])
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('warehouseServiceZoneTransferItems as items')
            .whereRef('transfers.id', '=', 'items.requestId')
            .select([
              'items.productName',
              'items.sku',
              'items.uomName',
            ])
            .select((qb) => [
              jsonArrayFrom(
                qb.selectFrom('warehouseServiceZoneTransferBarcodes as transferBarcodes')
                  .whereRef('transferBarcodes.itemId', '=', 'items.id')
                  .leftJoin('warehouseServiceBarcodes as barcode', 'transferBarcodes.barcodeId', 'barcode.id')
                  .select([
                    'barcode.barcode',
                    'barcode.lotNumber',
                    'barcode.expDate',
                    'transferBarcodes.quantity',
                  ]),
              ).$notNull().as('barcodes'),
            ]),
        ).$notNull().as('items'),
      ])
      // Sort
      .$if(sortBy === 'code' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.code', sortDirection))
      .$if(sortBy === 'warehouse' && !!sortDirection, (qb) =>
        qb.orderBy('warehouse.name', sortDirection))
      .$if(sortBy === 'importedZone' && !!sortDirection, (qb) =>
        qb.orderBy('importedZone.id', sortDirection))
      .$if(sortBy === 'exportedZone' && !!sortDirection, (qb) =>
        qb.orderBy('exportedZone.id', sortDirection))
      .$if(sortBy === 'status' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.status', sortDirection))
      .$if(sortBy === 'creatorName' && !!sortDirection, (qb) =>
        qb.orderBy('transfers.creatorName', sortDirection))
      .$if(!sortDirection && !sortBy, (qb) =>
        qb.orderBy('transfers.createdAt', 'desc'))
      .execute();
  }

  count(platformId: number, filter: FilterZoneTransferParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('transfers.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findByCode(
    platformId: number,
    code: string,
  ) {
    return this.prismaService.warehouseServiceZoneTransfer.findFirst({
      where: {
        platformId,
        code,
      },
    });
  }

  async create(
    order: Prisma.WarehouseServiceZoneTransferUncheckedCreateInput,
    items: CreateZoneTransferItemParams[],
  ) {
    const zoneTransfer = await this.txHost.tx.warehouseServiceZoneTransfer.create({
      data: order,
    });

    const zoneTransferItemsPromises = items.map(async (item) => this.txHost.tx.warehouseServiceZoneTransferItem.create({
      data: {
        requestId: zoneTransfer.id,
        platformId: zoneTransfer.platformId,
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        uomId: item.uomId,
        uomName: item.uomName,
        itemLineId: item.itemLineId,
        barcodes: {
          createMany: {
            data: item.barcodes.map((barcode) => ({
              ...barcode,
              platformId: zoneTransfer.platformId,
            })),
          },
        },
      },
    }));

    const zoneTransferItems = await Promise.all(zoneTransferItemsPromises);

    return {
      ...zoneTransfer,
      items: zoneTransferItems,
    };
  }

  async findById(platformId: number, id: number, includedCategories = false, includedItems = false, includedBarcodes = false) {
    return this.prismaService.kysely.selectFrom('warehouseServiceZoneTransfers as transfers')
      .selectAll('transfers')
      .$if(includedCategories, (qb) => qb
        .leftJoin(
          'warehouseServiceCategories as exportedZone',
          'exportedZone.id',
          'transfers.exportedZoneId',
        )
        .leftJoin(
          'warehouseServiceCategories as importedZone',
          'importedZone.id',
          'transfers.importedZoneId',
        )
        .leftJoin(
          'warehouseServiceCategories as warehouse',
          'warehouse.id',
          'transfers.warehouseId',
        )
        .select([
          'exportedZone.name as exportedZoneName',
          'exportedZone.color as exportedZoneColor',
          'importedZone.name as importedZoneName',
          'importedZone.color as importedZoneColor',
          'warehouse.name as warehouseName',
          'warehouse.color as warehouseColor',
        ]))
      .$if(includedItems, (qb) => qb.select((eb) => jsonArrayFrom(
        eb.selectFrom('warehouseServiceZoneTransferItems as items')
          .whereRef('transfers.id', '=', 'items.requestId')
          .selectAll('items')
          .$if(includedBarcodes, (subqb) => subqb.select((subeb) => jsonArrayFrom(
            subeb.selectFrom('warehouseServiceZoneTransferBarcodes as transferBarcodes')
              .whereRef('transferBarcodes.itemId', '=', 'items.id')
              .leftJoin('warehouseServiceBarcodes as barcode', 'transferBarcodes.barcodeId', 'barcode.id')
              .selectAll('transferBarcodes')
              .select([
                'barcode.barcode as barcode',
                'barcode.lotNumber as lotNumber',
                'barcode.expDate as expDate',
              ]),
          ).$notNull().as('barcodes'))),
      ).as('items')))
      .where('transfers.platformId', '=', platformId)
      .where('transfers.id', '=', id)
      .executeTakeFirstOrThrow();
  }
}
