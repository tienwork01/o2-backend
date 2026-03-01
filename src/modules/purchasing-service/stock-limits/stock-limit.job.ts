import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable } from '@nestjs/common';
import moment from 'moment-timezone';

import { logger } from '@n-utils';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { StockLimitService } from './stock-limit.service';

@Injectable()
export class StockLimitJob {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly stockLimitService: StockLimitService,
  ) { }

  private platformId = 1;

  @Cron(CronExpression.EVERY_DAY_AT_1AM, {
    timeZone: TIMEZONE_VN,
  })
  async handleCron() {
    const dateToCalculate = moment().tz(TIMEZONE_VN)
      .subtract(1, 'day')
      .toDate();

    await this.generateDailyStockSnapshot(dateToCalculate);
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async refreshCache() {
    await this.stockLimitService.generateAndCacheData(this.platformId);
  }

  private async generateDailyStockSnapshot(dateToCalculate: Date) {
    try {
      const data = await this.stockLimitService.generateData(this.platformId, dateToCalculate);

      const createData = data.map((one) => ({
        platformId: this.platformId,
        productId: one.productId,
        productName: one.productName,
        uomId: one.uomId,
        sku: one.sku,
        warehouseId: one.warehouseId,
        physicalQuantity: one.physicalQuantity,
        quantityToExport: one.quantityToExport,
        quantityToImport: one.quantityToImport,
        soldQuantity: one.soldQuantity,
        sellableDays: one.sellableDays,
        exportedSkinCareQuantity: one.exportedSkinCareQuantity,
        date: new Date(moment(dateToCalculate).tz(TIMEZONE_VN).format('YYYY-MM-DD')),
      }));

      await this.prisma.$transaction(async (tx) => {
        await tx.purchasingServiceStockLimit.deleteMany({
          where: {
            date: new Date(moment(dateToCalculate).tz(TIMEZONE_VN).format('YYYY-MM-DD')),
          },
        });

        await tx.purchasingServiceStockLimit.createMany({
          data: createData,
        });
      });
    } catch (error) {
      this.logger.error('Error generating daily stock limit snapshot', error);
    }
  }
}
