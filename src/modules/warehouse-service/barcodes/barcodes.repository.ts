import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OrderByDirectionExpression } from 'kysely';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterBarcodeParams } from './dtos/filter-barcode.dto';

@Injectable()
export class BarcodesRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly prismaReplica: PrismaReplicaService,
  ) { }

  private queryFilter(platformId: number, filter: FilterBarcodeParams, isExport: boolean = false) {
    const { productId, search } = filter;
    const prisma = isExport ? this.prismaReplica : this.prisma;
    return prisma.kysely.selectFrom('warehouseServiceBarcodes as barcodes')
      .where('barcodes.platformId', '=', platformId)
      .$if(!!productId, (qb) =>
        qb.where('barcodes.productId', '=', productId))
      .$if(!!search, (qb) =>
        qb.where((eb) => eb.or([
          eb('barcodes.barcode', 'ilike', `%${search}%`),
          eb('barcodes.sku', 'ilike', `%${search}%`),
          eb('barcodes.lotNumber', 'ilike', `%${search}%`),
          eb('barcodes.productName', 'ilike', `%${search}%`),
        ])));
  }

  async findAll(platformId: number, filter: FilterBarcodeParams) {
    const {
      page,
      pageSize,
      sortBy,
      sortDirection,
    } = filter;
    return this.queryFilter(platformId, filter)
      .selectAll('barcodes')
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      // Sort
      .$if(sortBy === 'product' && !!sortDirection, (qb) =>
        qb.orderBy('barcodes.productId', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'barcode' && !!sortDirection, (qb) =>
        qb.orderBy('barcodes.barcode', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'lotNumber' && !!sortDirection, (qb) =>
        qb.orderBy('barcodes.lotNumber', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'mfgDate' && !!sortDirection, (qb) =>
        qb.orderBy('barcodes.mfgDate', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'expDate' && !!sortDirection, (qb) =>
        qb.orderBy('barcodes.expDate', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'createdAt' && !!sortDirection, (qb) =>
        qb.orderBy('barcodes.createdAt', sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  count(platformId: number, filter: FilterBarcodeParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<number>('barcodes.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async export(platformId: number, filter: FilterBarcodeParams) {
    return this.queryFilter(platformId, filter, true)
      .selectAll('barcodes')
      .orderBy('barcodes.createdAt', 'desc')
      .execute();
  }

  async create(data: Prisma.WarehouseServiceBarcodeUncheckedCreateInput) {
    return this.prisma.warehouseServiceBarcode.create({
      data,
    });
  }

  async update(platformId: number, id: number, data: Prisma.WarehouseServiceBarcodeUncheckedUpdateInput) {
    const {
      lotNumber, mfgDate, expDate, barcode,
    } = data;

    // check if barcode is already in use
    const existingBarcode = await this.prisma.warehouseServiceBarcode.findFirst({
      where: {
        platformId,
        barcode: barcode as string,
      },
    });

    if (existingBarcode && existingBarcode.id !== id) {
      throw new BaseException(Errors.WAREHOUSE.BARCODE_EXISTED);
    }

    return this.prisma.warehouseServiceBarcode.update({
      data: {
        lotNumber,
        mfgDate,
        expDate,
        barcode,
      },
      where: {
        platformId,
        id,
      },
    });
  }

  async findOneById(platformId: number, id: number) {
    return this.prisma.warehouseServiceBarcode.findUnique({
      where: {
        platformId,
        id,
      },
    });
  }

  async getBarcodesByIds(platformId: number, ids: number[]) {
    return this.prisma.warehouseServiceBarcode.findMany({
      where: {
        platformId,
        id: {
          in: ids,
        },
      },
    });
  }

  async checkUnique(platformId: number, barcode: string) {
    return this.prisma.warehouseServiceBarcode.findFirst({
      where: {
        platformId,
        barcode,
      },
    });
  }

  async searchByBarcode(platformId: number, barcode: string, warehouseId?: number, stockZoneId?: number) {
    return this.prisma.warehouseServiceBarcode.findMany({
      where: {
        platformId,
        barcode: {
          contains: barcode,
          mode: 'insensitive',
        },
        ...(warehouseId && {
          barcodeStock: {
            some: {
              warehouseId,
              ...(stockZoneId && { stockZoneId }),
              quantity: {
                gt: 0,
              },
            },
          },
        }),
      },
    });
  }
}
