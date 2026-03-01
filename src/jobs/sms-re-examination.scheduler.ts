import { Injectable } from '@nestjs/common';
import moment from 'moment-timezone';

import { NOTIFICATIONS } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { CreateNotificationForReExaminationDto } from '@n-modules/notification-service/notifications/dto/create-notification-dto';
import { NotificationService } from '@n-modules/notification-service/notifications/notification.service';
import { logger } from '@n-utils';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CallTaskType, NotificationSenderType } from '@prisma/client';
import { sql } from 'kysely';

@Injectable()
export class SmsReExaminationScheduler {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) { }

  @Cron(CronExpression.EVERY_DAY_AT_9AM, {
    timeZone: TIMEZONE_VN,
  })
  async run() {
    const template = await this.prisma.notificationServiceNotificationTemplate.findFirst({
      where: {
        platformId: 1,
        id: NOTIFICATIONS.RE_EXAMINATION,
      },
    });

    const { message } = template;

    const reExaminations = await this.prisma.kysely
      .with('ranked_appointments_by_visit_date', (qb) =>
        qb.selectFrom('clinicServiceFollowUpAppointments')
          .select([
            'platformId',
            'customerId',
            sql`DATE(("appointment_date" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('appointmentDate'),
            sql`ROW_NUMBER() OVER (
          PARTITION BY customer_id
          ORDER BY visit_date DESC
        )`.as('rn'),
          ]))
      .selectFrom('ranked_appointments_by_visit_date')
      .select([
        'platformId',
        'customerId',
        'appointmentDate',
      ])
      .where('rn', '=', 1)
      .where('appointmentDate', '>=', moment().tz(TIMEZONE_VN).add(2, 'days').startOf('day')
        .toDate())
      .where('appointmentDate', '<=', moment().tz(TIMEZONE_VN).add(2, 'days').endOf('day')
        .toDate())
      .groupBy([
        'platformId',
        'customerId',
        'appointmentDate',
      ])
      .execute();

    const customerIds = reExaminations.map((reExamination) => reExamination.customerId);

    const customers = await this.prisma.customerServiceCustomer.findMany({
      where: {
        id: {
          in: customerIds,
        },
      },
    });

    const customerMap = customers.reduce((acc, customer) => {
      acc[customer.id] = customer;
      return acc;
    }, {});

    const data: CreateNotificationForReExaminationDto[] = reExaminations.map((reExamination) => ({
      platformId: reExamination.platformId,
      templateId: template.id,
      message,
      receiverId: reExamination.customerId,
      receiverName: customerMap[reExamination.customerId].name,
      receiverPhone: customerMap[reExamination.customerId].phone,
      receiverEmail: customerMap[reExamination.customerId].email,
      reExaminationDate: reExamination.appointmentDate as Date,
    }));

    // eslint-disable-next-line no-restricted-syntax
    for (const smsReExamination of data) {
      try {
        await this.notificationService.createSMSNotificationForReExamination(smsReExamination);
      } catch (error) {
        this.logger.error(`Failed to send SMS to ${smsReExamination.receiverPhone}: ${error.message}`);
      }
    }

    this.logger.info(`SMS Re-Examination Scheduler is running done with ${data.length} notifications`);
  }

  @Cron('30 11 * * *', {
    timeZone: TIMEZONE_VN,
  })
  async missingSMS() {
    if (!process.env.MISSING_SMS) {
      return;
    }

    const template = await this.prisma.notificationServiceNotificationTemplate.findFirst({
      where: {
        platformId: 1,
        id: NOTIFICATIONS.RE_EXAMINATION,
      },
    });

    const date = new Date(process.env.MISSING_SMS);
    const from = moment(date).tz(TIMEZONE_VN).startOf('days').toDate();
    const to = moment(date).tz(TIMEZONE_VN).endOf('days').toDate();
    const reExaminationDate = moment(date).tz(TIMEZONE_VN).add(2, 'days').startOf('days')
      .toDate();

    const sentSMS = await this.prisma.notificationServiceNotification.findMany({
      where: {
        templateId: template.id,
        createdAt: { gte: from, lte: to },
      },
      select: {
        receiverId: true,
      },
    });
    const customerIds = [...new Set(sentSMS.map((sms) => sms.receiverId))];

    const callTasks = await this.prisma.callServiceCallTask.findMany({
      where: {
        deadline: { gte: from, lte: to },
        type: {
          in: [CallTaskType.FOLLOW_UP_REMINDER, CallTaskType.FOLLOW_UP_REMINDER_NO_MEDICINE],
        },
        customerId: { notIn: customerIds },
      },
    });

    if (callTasks.length) {
      const data: CreateNotificationForReExaminationDto[] = callTasks.map((reExamination) => ({
        platformId: reExamination.platformId,
        templateId: template.id,
        message: template.message,
        receiverId: reExamination.customerId,
        receiverName: reExamination.customerName,
        receiverPhone: reExamination.customerPhone,
        reExaminationDate,
        senderType: NotificationSenderType.SYSTEM,
      }));

      // eslint-disable-next-line no-restricted-syntax
      for (const missingSMS of data) {
        try {
          await this.notificationService.createSMSNotificationForReExamination(missingSMS);
        } catch (error) {
          this.logger.error(`Failed to send SMS to ${missingSMS.receiverPhone}: ${error.message}`);
        }
      }

      this.logger.info(`Missing SMS Scheduler is running done with ${data.length} notifications`);
    } else {
      this.logger.info('No missing SMS found');
    }
  }
}
