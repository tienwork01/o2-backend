import { Injectable } from '@nestjs/common';
import { IZaloSender, ZaloChannelType } from './zalo-fns-sender.interface';
import { OtpFnsSender } from './otp-fns-sender';
import { CareFnsSender } from './care-fns-sender';
import { OtpDirectSender } from './otp-direct-sender';
import { CareDirectSender } from './care-direct-sender';

/**
 * Factory for creating Zalo senders
 * Supports both FNS and Direct API modes based on environment variable
 * Uses Factory Pattern to create appropriate sender based on channel type and mode
 */
@Injectable()
export class ZaloFnsSenderFactory {
  private readonly senders: Map<ZaloChannelType, IZaloSender> = new Map();
  private readonly useFns: boolean;

  constructor(
    private readonly otpFnsSender: OtpFnsSender,
    private readonly careFnsSender: CareFnsSender,
    private readonly otpDirectSender: OtpDirectSender,
    private readonly careDirectSender: CareDirectSender,
  ) {
    // Check if FNS mode is enabled (default: true for backward compatibility)
    this.useFns = process.env.ZALO_USE_FNS !== 'false';

    // Register senders based on mode
    if (this.useFns) {
      // FNS mode
      this.senders.set(ZaloChannelType.OTP, this.otpFnsSender);
      this.senders.set(ZaloChannelType.CARE, this.careFnsSender);
    } else {
      // Direct API mode
      this.senders.set(ZaloChannelType.OTP, this.otpDirectSender);
      this.senders.set(ZaloChannelType.CARE, this.careDirectSender);
    }
  }

  /**
   * Get sender by channel type
   */
  getSender(channelType: ZaloChannelType): IZaloSender {
    const sender = this.senders.get(channelType);
    if (!sender) {
      throw new Error(`Unknown Zalo channel type: ${channelType}`);
    }
    return sender;
  }

  /**
   * Get OTP sender (for security messages)
   */
  getOtpSender(): IZaloSender {
    return this.getSender(ZaloChannelType.OTP);
  }

  /**
   * Get CARE sender (for customer care messages)
   */
  getCareSender(): IZaloSender {
    return this.getSender(ZaloChannelType.CARE);
  }

  /**
   * Determine channel type based on job name or notification type
   */
  determineChannelType(jobName: string): ZaloChannelType {
    // OTP jobs always use OTP channel
    if (jobName === 'send-otp' || jobName === 'SEND_OTP') {
      return ZaloChannelType.OTP;
    }

    // All other messages use CARE channel
    return ZaloChannelType.CARE;
  }

  /**
   * Check if FNS mode is enabled
   */
  isFnsMode(): boolean {
    return this.useFns;
  }
}

