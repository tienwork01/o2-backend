import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { logger } from '@n-utils';
import { PrescriptionSendStatus } from '@n-database/kysely/enums';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import moment from 'moment-timezone';
import { PrescriptionsService } from './prescriptions.service';

@Injectable()
export class PrescriptionJob implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private readonly platformId = 1;

  constructor(
    private readonly prescriptionsService: PrescriptionsService,
    private readonly prismaService: PrismaService,
  ) { }

  async onModuleInit() {
    if (process.env.RUN_CREATE_PRESCRIPTIONS === 'true') {
      const visits = await this.prismaService.clinicServiceVisit.findMany({
        where: {
          staffId: 10735,
          createdAt: {
            gte: moment.tz(TIMEZONE_VN).clone().startOf('day')
              .toDate(),
            lte: moment.tz(TIMEZONE_VN).clone().endOf('day')
              .toDate(),
          },
        },
        take: 10,
      });

      // eslint-disable-next-line no-restricted-syntax
      for (const visit of visits) {
        await this.prescriptionsService.create(this.platformId, visit.id, visit.customerId);
      }
    }
  }

  // @Cron(CronExpression.EVERY_DAY_AT_1AM, {
  //   timeZone: TIMEZONE_VN,
  // })
  async handleCron() {
    await this.sendPrescriptions();
  }

  @Cron(CronExpression.EVERY_DAY_AT_8PM, {
    timeZone: TIMEZONE_VN,
  })
  async handleCreatePrescriptionsCron() {
    await this.createPrescriptionsForRecentVisits();
  }

  private async sendPrescriptions() {
    try {
      const prescriptions = await this.prescriptionsService.findMany(this.platformId, {
        sendStatus: PrescriptionSendStatus.PENDING,
      });

      await this.prescriptionsService.prepareAndSendPrescriptions(prescriptions, this.platformId);
      this.logger.info('Finish job sending prescriptions');
    } catch (error) {
      this.logger.error('Error sending prescriptions', error);
    }
  }

  private async createPrescriptionsForRecentVisits() {
    try {
      const now = moment.tz(TIMEZONE_VN);
      const startDate = now.clone().subtract(3, 'days').startOf('day')
        .toDate();
      const endDate = now.clone().endOf('day').toDate();

      const visits = await this.prismaService.clinicServiceVisit.findMany({
        where: {
          platformId: this.platformId,
          staffId: {
            not: null,
          },
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
          visitMovements: {
            every: {
              isActive: false,
            },
          },
        },
        select: {
          id: true,
          customerId: true,
        },
      });

      console.log('visits: ', visits);
      if (!visits.length) {
        this.logger.info('No visits to create integrated prescriptions');
        return;
      }

      const existingIntegrationPrescriptions = await this.prismaService.integrationServicePrescription.findMany({
        where: {
          platformId: this.platformId,
          visitId: {
            in: visits.map((visit) => visit.id),
          },
        },
        select: {
          visitId: true,
        },
      });

      const existedVisitIds = new Set(existingIntegrationPrescriptions.map((item) => item.visitId));
      const pendingVisits = visits.filter((visit) => !existedVisitIds.has(visit.id));

      if (!pendingVisits.length) {
        this.logger.info('No new visits to create integrated prescriptions');
        return;
      }

      // eslint-disable-next-line no-restricted-syntax
      for (const visit of pendingVisits) {
        await this.prescriptionsService.create(this.platformId, visit.id, visit.customerId);
      }

      this.logger.info(`Created integrated prescriptions for ${pendingVisits.length} visits`);
    } catch (error) {
      this.logger.error('Error creating prescriptions for recent visits', error);
    }
  }
}
