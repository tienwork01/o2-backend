import { Injectable, OnModuleInit } from '@nestjs/common';
import { logger } from '@n-utils';
import {
  CustomerLoyaltyPointTransactionType, Prisma, PromotionType,
} from '@prisma/client';
import { PrismaService } from '../database/prisma/prisma.service';

@Injectable()
export class ConvertLoyaltyPointsToVouchers implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private readonly platformId = 1;

  private readonly limit = 1000;

  private readonly maxVoucherAmount = 500000;

  constructor(private readonly prisma: PrismaService) { }

  async onModuleInit() {
    if (process.env.RUN_CONVERT_LOYALTY_TO_VOUCHER === 'true') {
      await this.convertLoyaltyPointsToVouchers();
    }
  }

  private async convertLoyaltyPointsToVouchers() {
    const promotion = await this.prisma.promotionServicePromotion.findFirst({
      where: {
        platformId: this.platformId,
        isActive: true,
        promotionType: PromotionType.CONVERTED_FROM_LOYALTY_POINTS,
      },
    });

    const promotionId = promotion.id;

    let hasMore = true;

    let page = 1;

    while (hasMore) {
      const customers = await this.prisma.customerServiceCustomer.findMany({
        where: {
          loyaltyPoint: { gt: 0 },
        },
        orderBy: {
          id: 'desc',
        },
        skip: this.limit * (page - 1),
        take: this.limit,
      });

      page += 1;

      if (customers.length < this.limit) {
        hasMore = false;
      }

      const vouchers: Prisma.PromotionServiceVoucherCreateManyInput[] = [];

      customers.forEach((customer) => {
        const { loyaltyPoint } = customer;
        const customerId = customer.id;
        const customerName = customer.name;
        const customerPhone = customer.phone;
        const numFullVouchers = Math.floor(loyaltyPoint / this.maxVoucherAmount);
        const remainingPoints = loyaltyPoint % this.maxVoucherAmount;

        // Add 500k vouchers
        vouchers.push(...Array(numFullVouchers).fill(null).map((_, index) => ({
          platformId: this.platformId,
          promotionId,
          code: `${index}${customerId}${loyaltyPoint}`,
          maxDiscountAmount: this.maxVoucherAmount,
          customerId,
          customerName,
          customerPhone,
        })));

        // Add remaining points as final voucher if any
        if (remainingPoints > 0) {
          vouchers.push({
            platformId: this.platformId,
            promotionId,
            code: `${numFullVouchers}${customerId}${loyaltyPoint}`,
            maxDiscountAmount: remainingPoints,
            customerId,
            customerName,
            customerPhone,
          });
        }
      });

      try {
        await this.prisma.$transaction(async (tx) => {
          const voucherResult = await tx.promotionServiceVoucher.createManyAndReturn({
            data: vouchers,
          });

          const transactions = voucherResult.map((voucher) => {
            const foundCustomer = customers.find((customer) => customer.id === voucher.customerId);

            const { tierId } = foundCustomer;

            return {
              platformId: this.platformId,
              customerId: voucher.customerId,
              tierId,
              loyaltyPoint: -voucher.maxDiscountAmount,
              accumulatedPoint: 0,
              type: CustomerLoyaltyPointTransactionType.converted_to_voucher,
              voucherId: voucher.id,
              voucherCode: voucher.code,
            };
          });

          await tx.customerServiceLoyaltyPointTransaction.createMany({
            data: transactions,
          });

          await tx.customerServiceCustomer.updateMany({
            data: {
              loyaltyPoint: 0,
            },
            where: {
              id: { in: customers.map((customer) => customer.id) },
            },
          });
        });

        this.logger.info(`Created ${vouchers.length} vouchers on page ${page}`);
      } catch (error) {
        this.logger.error(`Error creating vouchers on page ${page}`, error);
        break;
      }
    }
  }
}
