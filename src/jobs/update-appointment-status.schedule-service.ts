import { Injectable, OnModuleInit } from '@nestjs/common';
import * as cron from 'node-cron';
import { PrismaService } from '@n-database/prisma/prisma.service';
import moment from 'moment-timezone';

import { logger } from '@n-utils';
import { sql } from 'kysely';
import { TIMEZONE_VN } from '../constants/timezone.constant';

@Injectable()
export class AutoUpdateAppointmentStatusJobService implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private isFirstRun = true;

  constructor(private readonly prisma: PrismaService) { }

  async onModuleInit() {
    cron.schedule('2,32 8-21 * * *', () => {
      this.autoUpdateAppointmentStatus();
    }, {
      timezone: TIMEZONE_VN,
    });
  }

  private async autoUpdateAppointmentStatus() {
    try {
      if (this.isFirstRun) {
        this.isFirstRun = false;
      }

      await this.prisma.kysely
        .updateTable('scheduleServiceAppointments as a')
        .where((qb) => qb.or([
          // Appointments from previous dates
          qb.eb('a.date', '<', moment().tz(TIMEZONE_VN).startOf('days').toDate()),
          // Appointments on current date but with shifts already ended
          qb.and([
            qb.eb('a.date', '=', sql<Date>`(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`),
            qb.exists(
              qb.selectFrom('scheduleServiceShifts as s')
                .whereRef('s.id', '=', 'a.shiftId')
                .where('s.end', '<', sql<Date>`(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::time`),
            ),
          ]),
        ]))
        .where('a.statusId', '=', 1) // Only pending appointments
        .set({
          statusId: 4,
          updatedAt: new Date(),
        })
        .execute();

      this.logger.info('auto-update-appointment-status-job successfully!');
    } catch (error) {
      this.logger.error('auto-update-appointment-status-job error:', error);
    } finally {
      await this.prisma.$disconnect();
    }
  }
}
