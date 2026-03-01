import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import {
  Injectable,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ZaloService } from './zalo.service';

/**
 * Zalo Scheduler
 * Only runs in Direct API mode (when ZALO_USE_FNS=false)
 * Handles daily token expiry check at 8 AM
 */
@Injectable()
export class ZaloScheduler implements OnModuleInit {
  private readonly logger = new Logger('ZaloScheduler');

  constructor(
    private readonly zaloService: ZaloService,
  ) { }

  async onModuleInit() {
    const isFnsMode = process.env.ZALO_USE_FNS !== 'false';
    if (isFnsMode) {
      this.logger.warn('ZaloScheduler should not be registered in FNS mode. This is a configuration error.');
    } else {
      this.logger.log('ZaloScheduler initialized - token expiry check will run daily at 8 AM (VN timezone)');
    }
  }

  // Cron job chạy hàng ngày lúc 8h sáng (timezone UTC+7 cho Việt Nam)
  // Only runs in Direct API mode
  @Cron(CronExpression.EVERY_DAY_AT_8AM, {
    timeZone: TIMEZONE_VN,
  })
  async handleTokenExpiryCheck() {
    await this.zaloService.handleTokenExpiryCheck();
  }
}