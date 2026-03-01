import { Injectable, OnModuleInit } from '@nestjs/common';
import * as cron from 'node-cron';
import { PrismaService } from '@n-database/prisma/prisma.service';

import { allRecordsCondition, logger } from '@n-utils';

@Injectable()
export class TierJobService implements OnModuleInit {
  private readonly listServiceTier = [
    this.prisma.productServiceTier,
  ];

  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private isFirstRun = true;

  constructor(private readonly prisma: PrismaService) { }

  // */5 * * * *: Every 5 minutes
  async onModuleInit() {
    cron.schedule('0 0,12 * * *', () => {
      this.tierSyncData();
    });
  }

  private async tierSyncData() {
    try {
      if (this.isFirstRun) {
        this.isFirstRun = false;
      }

      const tiersFromCustomerService = await this.prisma.customerServiceTier.findMany({ where: allRecordsCondition });

      const tierIds = tiersFromCustomerService.map((tier) => tier.id);

      const updateOperations = tiersFromCustomerService.map((tier) => ({
        where: { id: tier.id, ...allRecordsCondition },
        data: tier,
      }));

      await Promise.all(this.listServiceTier.map(async (serviceTier: any) => {
        const existingCategories = await serviceTier.findMany({
          where: {
            id: { in: tierIds },
            ...allRecordsCondition,
          },
        });

        const existingTierIds = new Set(existingCategories.map((tier) => tier.id));

        const tiersToUpdate = updateOperations.filter((operation) =>
          existingTierIds.has(operation.where.id));

        const tiersToCreate = tiersFromCustomerService.filter((tier) =>
          !existingTierIds.has(tier.id));

        if (tiersToUpdate.length > 0) {
          await Promise.all(tiersToUpdate.map(async (operation) =>
            serviceTier.update(operation)));
        }

        if (tiersToCreate.length > 0) {
          await serviceTier.createMany({
            data: tiersToCreate,
          });
        }
      }));

      this.logger.info('Sync customer_service_tiers successfully!');
    } catch (error) {
      this.logger.error('Sync customer_service_tiers error:', error);
    } finally {
      await this.prisma.$disconnect();
    }
  }
}
