import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { PromotionType } from '@prisma/client';

@Injectable()
export class AmbassadorRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async getSuccessfulInvitations(customerId: number) {
    return this.txHost.tx.promotionServiceAmbassadorVoucherUsage.findMany({
      where: {
        voucher: {
          customerId,
        },
        customerId: {
          not: customerId,
        },
      },
      select: {
        customerId: true,
        customerName: true,
        customerPhone: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findAmbassadorVoucherByCode(platformId: number, code: string) {
    return this.prismaService.promotionServiceVoucher.findFirst({
      where: {
        platformId,
        code,
      },
      include: {
        promotion: true,
      },
    });
  }

  async findAmbassadorVoucherById(platformId: number, voucherId: number) {
    return this.prismaService.promotionServiceVoucher.findFirst({
      where: {
        platformId,
        id: voucherId,
        promotion: {
          promotionType: PromotionType.AMBASSADOR,
        },
      },
      include: {
        promotion: true,
      },
    });
  }

  async findAmbassadorVoucherUsageByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.promotionServiceAmbassadorVoucherUsage.findFirst({
      where: {
        platformId,
        customerId,
      },
    });
  }

  async createAmbassadorVoucherUsage(platformId: number, voucherId: number, customerId: number, customerName: string, customerPhone: string) {
    return this.txHost.tx.promotionServiceAmbassadorVoucherUsage.create({
      data: {
        platformId,
        customerId,
        voucherId,
        customerName,
        customerPhone,
      },
    });
  }

  async deleteAmbassadorVoucherUsage(platformId: number, voucherId: number, customerId: number) {
    return this.txHost.tx.promotionServiceAmbassadorVoucherUsage.deleteMany({
      where: {
        platformId,
        customerId,
        voucherId,
      },
    });
  }
}
