import { Cron, CronExpression } from '@nestjs/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { logger } from '@n-utils';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import moment from 'moment-timezone';
import { SendSignatureWarningRequest } from '@n-protos/gen/src/protos/notification-services_pb';
import { OtpDeliveryMethod } from '@prisma/client';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class SignaturesJob {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private readonly platformId = 1;

  private notificationGrpcService;

  constructor(
    private readonly prismaService: PrismaService,
    @Inject('NOTIFICATION_GRPC_SERVICE') private readonly grpcClient: ClientGrpc,
  ) {
    this.notificationGrpcService = this.grpcClient.getService('NotificationServices');
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM, {
    timeZone: TIMEZONE_VN,
  })
  async handleCron() {
    await this.sendNotifications();
  }

  private async sendNotifications() {
    try {
      const today = moment.tz(TIMEZONE_VN).clone().format('YYYY-MM-DD');

      const signatures = await this.prismaService.authServiceSignature.findMany({
        where: {
          platformId: this.platformId,
          expiredAt: {
            gte: moment(today).add(30, 'day').startOf('day').toDate(),
            lte: moment(today).add(30, 'day').endOf('day').toDate(),
          },
        },
        include: {
          user: true,
        },
      });

      const expiredAt = moment(today).add(30, 'day').startOf('day').format('DD/MM/YYYY');

      // eslint-disable-next-line no-restricted-syntax
      for (const signature of signatures) {
        const sendSignatureWarningRequest = new SendSignatureWarningRequest(
          {
            date: expiredAt,
            data: {
              phone: signature.user.phone,
              email: signature.user.email,
              otpDeliveryMethod: signature.user.email ? OtpDeliveryMethod.EMAIL : OtpDeliveryMethod.ZALO,
            },
          },
        );

        await firstValueFrom(this.notificationGrpcService.sendSignatureWarning(sendSignatureWarningRequest));
      }

      this.logger.info('Finish job sending signature warnings');
    } catch (error) {
      this.logger.error('Error sending signature warnings', error);
    }
  }
}
