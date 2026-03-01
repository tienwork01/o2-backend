import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable } from '@nestjs/common';
import { logger } from '@n-utils';
import { PrismaService } from '../database/prisma/prisma.service';

@Injectable()
export class UpdateProductConsumableStatus {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(private readonly prisma: PrismaService) { }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)

  async handleCron() {
    await this.updateConsumableStatus();
  }

  private async updateConsumableStatus() {
    // Get today's date in ISO format
    const today = new Date().toISOString();

    try {
      const result = await this.prisma.productServiceProductConsumable.updateMany({
        data: {
          isActive: false,
        },
        where: {
          endDate: { lt: today },
        },
      });
      this.logger.info(`Updated ${result.count} consumables to the default group.`);
    } catch (error) {
      this.logger.error('Error updating consumable status', error);
    }
  }
}
