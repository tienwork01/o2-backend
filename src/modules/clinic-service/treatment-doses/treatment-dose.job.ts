import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import moment from 'moment-timezone';

import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { logger } from '@n-utils';
import { TreatmentDoseService } from './treatment-dose.service';

@Injectable()
export class TreatmentDoseJob {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly treatmentDoseService: TreatmentDoseService,
  ) { }

  private platformId = 1;

  @Cron(CronExpression.EVERY_DAY_AT_3AM, {
    timeZone: TIMEZONE_VN,
  })
  async handleCron() {
    try {
      const dateToCalculate = moment.tz(TIMEZONE_VN)
        .subtract(1, 'day')
        .toDate();

      await this.treatmentDoseService.syncTreatmentDoseCompletionStatus(this.platformId, dateToCalculate);
    } catch (error) {
      this.logger.error('Error syncing treatment dose completion status', error);
    }
  }
}
