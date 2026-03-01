import { Injectable } from '@nestjs/common';
import { ZaloChannelType } from './zalo-channel-type.enum';
import { IZaloSenderStrategy } from './strategies/zalo-sender-strategy.interface';
import { OtpZaloSenderStrategy } from './strategies/otp-zalo-sender.strategy';
import { CareZaloSenderStrategy } from './strategies/care-zalo-sender.strategy';

@Injectable()
export class ZaloSenderFactory {
  constructor(
    private readonly otpSender: OtpZaloSenderStrategy,
    private readonly careSender: CareZaloSenderStrategy,
  ) {}

  getSender(channelType: ZaloChannelType): IZaloSenderStrategy {
    switch (channelType) {
      case ZaloChannelType.OTP:
        return this.otpSender;
      case ZaloChannelType.CARE:
        return this.careSender;
      default:
        throw new Error(`Unknown Zalo channel type: ${channelType}`);
    }
  }
}

