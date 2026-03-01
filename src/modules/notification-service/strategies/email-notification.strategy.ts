import { Injectable } from '@nestjs/common';
import { EmailService } from '../email/email.service';
import { INotificationStrategy } from './notification-strategy.interface';

@Injectable()
export class EmailNotificationStrategy implements INotificationStrategy {
  constructor(
    private readonly emailService: EmailService,
  ) { }

  getChannelName(): string {
    return 'EMAIL';
  }

  async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }): Promise<void> {
    const { email } = data;
    if (!email) {
      throw new Error('Email is required for EMAIL notification');
    }

    await this.emailService.sendOtpToCustomer(platformId, otpCode, { email });
  }

  async sendSignatureWarning(platformId: number, date: string, data: { phone?: string; email?: string }): Promise<void> {
    const { email } = data;
    if (!email) {
      throw new Error('Email is required for EMAIL notification');
    }

    await this.emailService.sendSignatureWarning(date, { email });
  }
}

