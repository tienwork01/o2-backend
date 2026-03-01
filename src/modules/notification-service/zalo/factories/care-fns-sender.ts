import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { NotificationStatus } from '@prisma/client';
import { logger } from '@n-utils';
import { NotificationRepository } from '../../notifications/notification.repository';
import { IZaloSender, ZaloChannelType } from './zalo-fns-sender.interface';

/**
 * FNS Sender for CARE channel (O2 skin chăm sóc khách hàng - other messages)
 * Uses FNS service to send messages (no token management required)
 */
@Injectable()
export class CareFnsSender implements IZaloSender {
  private readonly loggerTerminal = new Logger('CareFnsSender');
  private readonly logger = logger({
    infoFile: 'notification-zalo-care-info.log',
    errorFile: 'notification-zalo-care-error.log',
  });

  constructor(
    private readonly httpService: HttpService,
    private readonly notificationRepository: NotificationRepository,
  ) { }

  getChannelType(): ZaloChannelType {
    return ZaloChannelType.CARE;
  }

  getAppId(): string {
    return process.env.FNS_APP_CSKH_ID || '';
  }

  async sendMessage(
    templateId: string,
    phone: string,
    data: Record<string, string>,
    notificationId?: number,
  ): Promise<void> {
    const {
      FNS_SEND_MESSAGE_ENDPOINT: url,
      FNS_APP_CSKH_ID: appId,
      FNS_SECRET_CSKH_KEY: appSecret,
    } = process.env;

    if (!url || !appId || !appSecret) {
      throw new Error('FNS CARE configuration is missing');
    }

    const payload = {
      phone,
      template_id: templateId,
      template_data: data,
    };

    const headers = {
      'Content-Type': 'application/json',
      'app-id': appId,
      'secret-key': appSecret,
    };

    try {
      this.loggerTerminal.debug(`Sending CARE FNS message to ${phone} with template ${templateId}`);
      this.logger.info(`Sending CARE FNS message`, { phone, templateId, data });

      const response = await firstValueFrom(
        this.httpService.post(url, payload, { headers }),
      );

      const isSuccess = response.data?.code === 1;

      if (notificationId) {
        await this.notificationRepository.updateNotificationStatus(
          notificationId,
          isSuccess ? NotificationStatus.SENT : NotificationStatus.FAILED,
        );
      }

      this.loggerTerminal.log(`CARE FNS message sent successfully to ${phone}`);
      this.logger.info(`CARE FNS message sent successfully`, { phone, templateId, response: response.data });
    } catch (error) {
      this.loggerTerminal.error('Error sending CARE FNS message', error);
      this.logger.error('Error sending CARE FNS message', { phone, templateId, error });

      const anyError = error as any;
      if (anyError?.response) {
        this.loggerTerminal.error(
          'FNS CARE ERROR RESPONSE →',
          anyError.response.status,
          anyError.response.data,
        );
        this.logger.error(
          `FNS CARE ERROR RESPONSE: ${JSON.stringify({
            status: anyError.response.status,
            data: anyError.response.data,
          })}`,
        );
      }

      if (notificationId) {
        await this.notificationRepository.updateNotificationStatus(
          notificationId,
          NotificationStatus.FAILED,
        );
      }

      throw error;
    }
  }
}

