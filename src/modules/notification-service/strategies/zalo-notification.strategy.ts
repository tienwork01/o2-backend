import { Injectable } from '@nestjs/common';
import { ZaloService } from '../zalo/zalo.service';
import { INotificationStrategy } from './notification-strategy.interface';

@Injectable()
export class ZaloNotificationStrategy implements INotificationStrategy {
  constructor(
    private readonly zaloService: ZaloService,
  ) { }

  getChannelName(): string {
    return 'ZALO';
  }

  async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }): Promise<void> {
    const { phone } = data;
    if (!phone) {
      throw new Error('Phone number is required for ZALO notification');
    }

    await this.zaloService.sendOtpToCustomer(platformId, otpCode, { phone });
  }

  async sendSignatureWarning(platformId: number, date: string, data: { phone?: string; email?: string }): Promise<void> {
    const { phone } = data;
    if (!phone) {
      throw new Error('Phone number is required for ZALO notification');
    }

    await this.zaloService.sendSignatureWarning(date, { phone });
  }
}

