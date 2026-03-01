import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PromotionStatus } from '@n-database/kysely/enums';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { logger } from '@n-utils';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OrderStatus } from '@prisma/client';
import moment from 'moment-timezone';

@Injectable()
export class PromotionJob implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async onModuleInit() {
  }

  @Cron(CronExpression.EVERY_DAY_AT_1AM, {
    timeZone: TIMEZONE_VN,
  })
  async handleCron() {
    await this.expireYesterdayPromotions();
    await this.expireYesterdayVouchers();
  }

  private async expireYesterdayPromotions() {
    try {
      const yesterdayStart = moment().tz(TIMEZONE_VN).subtract(1, 'day').startOf('day').toDate();
      const yesterdayEnd = moment().tz(TIMEZONE_VN).subtract(1, 'day').endOf('day').toDate();

      // Lấy tất cả promotion có endDate nằm trong ngày hôm qua và vẫn đang ACTIVE
      const promotions = await this.prismaService.promotionServicePromotion.findMany({
        where: {
          promotionStatus: PromotionStatus.ACTIVE,
          endDate: {
            gte: yesterdayStart,
            lte: yesterdayEnd,
          },
        },
      });

      if (promotions.length === 0) {
        this.logger.info('No promotions expired yesterday');
        return;
      }

      const ids = promotions.map(v => v.id);

      // Cập nhật trạng thái -> EXPIRED
      await this.prismaService.$transaction(async (tx) => {
        tx.promotionServicePromotion.updateMany({
          where: { id: { in: ids } },
          data: { promotionStatus: PromotionStatus.DONE },
        });

        tx.orderServicePromotion.updateMany({
          where: {
            promotionId: {
              in: ids,
            },
            voucherId: null,
            order: {
              status: OrderStatus.NEW,
            },
          },
          data: {
            isActive: false,
          }
        })
      });

      this.logger.info(`Expired ${promotions.length} promotions`);
    } catch (error) {
      this.logger.error('Error expiring promotions', error);
    }
  }

  /** Tìm voucher hết hạn vào hôm qua và cập nhật trạng thái */
  private async expireYesterdayVouchers() {
    try {
      const yesterdayStart = moment().tz(TIMEZONE_VN).subtract(1, 'day').startOf('day').toDate();
      const yesterdayEnd = moment().tz(TIMEZONE_VN).subtract(1, 'day').endOf('day').toDate();

      const vouchers = await this.prismaService.promotionServiceVoucher.findMany({
        where: {
          expiredAt: {
            gte: yesterdayStart,
            lte: yesterdayEnd,
          },
        },
      });

      if (vouchers.length === 0) {
        this.logger.info('No vouchers expired yesterday');
        return;
      }

      const ids = vouchers.map(v => v.id);

      // Cập nhật trạng thái voucher trong đơn hàng -> EXPIRED
      await this.prismaService.orderServicePromotion.updateMany({
        where: {
          voucherId: { in: ids },
          order: {
            status: OrderStatus.NEW,
          },
        },
        data: { isActive: false },
      });

      this.logger.info(`Expired ${vouchers.length} vouchers`);
    } catch (error) {
      this.logger.error('Error expiring vouchers', error);
    }
  }
}
