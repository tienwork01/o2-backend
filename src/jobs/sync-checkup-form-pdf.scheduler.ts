import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { FormType } from '@prisma/client';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { FormResponseService } from '@n-modules/form-service/form-response/form-response.service';
import { logger } from '@n-utils';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';

@Injectable()
export class SyncCheckupFormPdfScheduler {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly formResponseService: FormResponseService,
  ) { }

  @Cron(CronExpression.EVERY_DAY_AT_2AM, {
    timeZone: TIMEZONE_VN,
  })
  async syncCheckupFormPdfs() {
    this.logger.info('Starting sync checkup form PDFs job');

    try {
      let hasMore = true;
      let page = 0;
      const limit = 100;
      let totalProcessed = 0;
      let totalSuccess = 0;
      let totalSkipped = 0;
      let totalErrors = 0;

      while (hasMore) {
        // Find visits that have checkup form responses
        const formResponses = await this.prisma.formServiceFormResponse.findMany({
          where: {
            form: {
              type: FormType.CHECKUP_RESULT_V2,
              isActive: true,
            },
          },
          select: {
            platformId: true,
            referenceCode: true,
          },
          distinct: ['platformId', 'referenceCode'],
          orderBy: {
            createdAt: 'desc',
          },
          skip: page * limit,
          take: limit,
        });

        if (formResponses.length < limit) {
          hasMore = false;
        }

        page += 1;

        // Process each form response
        // eslint-disable-next-line no-restricted-syntax
        for (const formResponse of formResponses) {
          try {
            totalProcessed += 1;

            // Check if visit exists and if PDF needs to be regenerated
            const visitId = Number(formResponse.referenceCode);
            if (Number.isNaN(visitId)) {
              this.logger.warn(`Invalid referenceCode: ${formResponse.referenceCode}`);
              totalSkipped += 1;
              continue;
            }

            // Check if visit exists
            const visit = await this.prisma.clinicServiceVisit.findFirst({
              where: {
                id: visitId,
                platformId: formResponse.platformId,
              },
              select: {
                id: true,
                checkupFormFileUrl: true,
              },
            });

            if (!visit) {
              this.logger.warn(`Visit not found: ${visitId} for platform ${formResponse.platformId}`);
              totalSkipped += 1;
              continue;
            }

            // Generate and save PDF
            await this.formResponseService.saveCheckupFormPdf(
              formResponse.platformId,
              formResponse.referenceCode,
            );

            totalSuccess += 1;

            if (totalProcessed % 50 === 0) {
              this.logger.info(
                `Processed ${totalProcessed} checkup forms: ${totalSuccess} success, ${totalSkipped} skipped, ${totalErrors} errors`,
              );
            }
          } catch (error) {
            totalErrors += 1;
            this.logger.error(
              `Error processing checkup form PDF for visit ${formResponse.referenceCode}: ${error.message}`,
              error.stack,
            );
          }
        }
      }

      this.logger.info(
        `Sync checkup form PDFs job completed: ${totalProcessed} processed, ${totalSuccess} success, ${totalSkipped} skipped, ${totalErrors} errors`,
      );
    } catch (error) {
      this.logger.error('Sync checkup form PDFs job failed:', error);
    }
  }
}

