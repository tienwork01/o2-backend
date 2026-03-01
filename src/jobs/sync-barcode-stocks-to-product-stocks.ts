/* eslint-disable no-restricted-syntax */
import { Injectable, OnModuleInit } from '@nestjs/common';
import * as cron from 'node-cron';
import { CategoryType, Prisma } from '@prisma/client';

import { logger } from '@n-utils';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { sql } from 'kysely';
import { TIMEZONE_VN } from '../constants/timezone.constant';

@Injectable()
export class SyncBarcodeStocksToProductStocksService implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(private readonly prisma: PrismaService) { }

  // 0 * * * *: Every 00h and 12h
  async onModuleInit() {
    cron.schedule('0 0,12,17 * * *', async () => {
      await this.processStocks();
    }, {
      timezone: TIMEZONE_VN,
    });
  }

  async processStocks() {
    await this.createMissingProductStocks();
    await this.updateAvailableQuantity();
  }

  private async createMissingProductStocks() {
    try {
      await this.prisma.kysely
        .with('stockAggregations', (qb) =>
          qb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
            .leftJoin('warehouseServiceBarcodes as barcodes', 'barcodeStocks.barcodeId', 'barcodes.id')
            .select([
              'barcodes.platformId',
              'barcodes.productId',
              'barcodes.productName',
              'barcodes.sku',
              'barcodes.uomId',
              'barcodes.uomName',
              'barcodeStocks.warehouseId',
              sql<string>`SUM(barcode_stocks.quantity)`.as('totalQuantity'),
            ])
            .groupBy([
              'barcodeStocks.warehouseId',
              'barcodes.platformId',
              'barcodes.productId',
              'barcodes.productName',
              'barcodes.sku',
              'barcodes.uomId',
              'barcodes.uomName',
            ]))
        .insertInto('warehouseServiceProductStocks')
        .columns([
          'platformId',
          'productId',
          'productName',
          'sku',
          'uomId',
          'uomName',
          'warehouseId',
          'availableQuantity',
          'physicalQuantity',
        ])
        .expression((eb) => eb
          .selectFrom('stockAggregations')
          .select([
            'platformId',
            'productId',
            'productName',
            'sku',
            'uomId',
            'uomName',
            'warehouseId',
            'totalQuantity',
            'totalQuantity',
          ]))
        .onConflict((oc) => oc
          .columns(['platformId', 'productId', 'warehouseId'])
          .doUpdateSet({
            physicalQuantity: (eb) => eb.ref('excluded.physicalQuantity'),
            updatedAt: new Date(),
          }))
        .execute();

      this.logger.info('Sync BarcodeStocks to ProductStocks successfully!');
    } catch (error) {
      this.logger.error('Sync BarcodeStocks to ProductStocks error:', error);
    } finally {
      await this.prisma.$disconnect();
    }
  }

  // private async createMissingProductStocks() {
  //   try {
  //     const barcodeStocks = await this.prisma.kysely.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
  //       .leftJoin('warehouseServiceBarcodes as barcodes', 'barcodeStocks.barcodeId', 'barcodes.id')
  //       .select(({ fn }) => [
  //         'barcodes.platformId',
  //         'barcodes.productId',
  //         'barcodes.productName',
  //         'barcodes.sku',
  //         'barcodes.uomId',
  //         'barcodes.uomName',
  //         // 'barcodeStocks.barcodeId',
  //         'barcodeStocks.warehouseId',
  //         fn.sum<string>('barcodeStocks.quantity').as('totalQuantity'),
  //       ])
  //       .groupBy([
  //         // 'barcodeStocks.barcodeId',
  //         'barcodeStocks.warehouseId',
  //         'barcodes.platformId',
  //         'barcodes.productId',
  //         'barcodes.productName',
  //         'barcodes.sku',
  //         'barcodes.uomId',
  //         'barcodes.uomName',
  //       ])
  //       .execute();

  //     // eslint-disable-next-line no-restricted-syntax
  //     for (const barcodeStock of barcodeStocks) {
  //       try {
  //         await this.prisma.warehouseServiceProductStock.upsert({
  //           where: {
  //             platformId_productId_warehouseId: {
  //               platformId: barcodeStock.platformId,
  //               productId: barcodeStock.productId,
  //               warehouseId: barcodeStock.warehouseId,
  //             },
  //           },
  //           create: {
  //             platformId: barcodeStock.platformId,
  //             productId: barcodeStock.productId,
  //             productName: barcodeStock.productName,
  //             sku: barcodeStock.sku,
  //             uomId: barcodeStock.uomId,
  //             uomName: barcodeStock.uomName,
  //             warehouseId: barcodeStock.warehouseId,
  //             availableQuantity: Number(barcodeStock.totalQuantity),
  //             physicalQuantity: Number(barcodeStock.totalQuantity),
  //           },
  //           update: {
  //             physicalQuantity: Number(barcodeStock.totalQuantity),
  //           },
  //         });
  //       } catch (error) {
  //         // eslint-disable-next-line no-console
  //         console.log('error', error.message);
  //       }
  //     }
  //     this.logger.info('Sync BarcodeStocks to ProductStocks successfully!');
  //   } catch (error) {
  //     this.logger.error('Sync BarcodeStocks to ProductStocks error:', error);
  //   } finally {
  //     await this.prisma.$disconnect();
  //   }
  // }

  private async updateAvailableQuantity() {
    const platformId = 1;

    const warehouses = await this.prisma.warehouseServiceCategory.findMany({
      where: {
        platformId,
        categoryType: CategoryType.warehouse,
      },
      select: {
        id: true,
      },
    });

    const productIds = await this.prisma.warehouseServiceProductStock.findMany({
      where: {
        platformId,
      },
      select: {
        productId: true,
      },
    });

    const uniqueProductIds = [...new Set(productIds.map((product) => product.productId))];

    for (const productId of uniqueProductIds) {
      for (const warehouse of warehouses) {
        await this.prisma.$executeRaw`CALL update_available_quantity(${Prisma.sql`${warehouse.id}::integer`}, 
      ${Prisma.sql`${platformId}::integer`}, ${Prisma.sql`${[productId]}::integer[]`})`;
      }
    }

    // await Promise.all(warehouses.map((warehouse) =>
    //   this.prisma.$executeRaw`CALL update_available_quantity(${Prisma.sql`${warehouse.id}::integer`},
    // ${Prisma.sql`${platformId}::integer`}, ${Prisma.sql`NULL::integer[]`})`));

    // eslint-disable-next-line no-console
    console.log('Available quantity updated for all warehouses');
  }
}
