import { Injectable } from '@nestjs/common';
import { SmsService } from '../sms/sms.service';
import { INotificationStrategy } from './notification-strategy.interface';

@Injectable()
export class SmsNotificationStrategy implements INotificationStrategy {
  constructor(
    private readonly smsService: SmsService,
  ) { }

  getChannelName(): string {
    return 'SMS';
  }

  async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }): Promise<void> {
    const { phone } = data;
    if (!phone) {
      throw new Error('Phone number is required for SMS notification');
    }

    await this.smsService.sendOtpToCustomer(platformId, otpCode, { phone });
  }

  async sendSignatureWarning(platformId: number, date: string, data: { phone?: string; email?: string }): Promise<void> {
    throw new Error('SMS channel does not support signature warning');
  }
}

