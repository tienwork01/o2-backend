import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma, PromotionStatus, PromotionType } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { allRecordsCondition } from '@n-utils';
import moment from 'moment-timezone';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { CreateDraftPromotionDto } from './dtos/create-draft-promotion.dto';
import { FilterPromotionParams } from './dtos/filter-promotion.dto';
import { Repository } from './dtos/repository.dto';

@Injectable()
export class PromotionRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  private whereFilter(platformId: number, filter?: FilterPromotionParams): Prisma.PromotionServicePromotionWhereInput {
    const {
      from, to, statuses, search, types,
    } = filter;

    return {
      platformId,
      AND: [
        {
          code: {
            not: null,
          },
        },
        {
          code: {
            not: '',
          },
        },
      ],
      ...(!!from && { startDate: { gte: from } }),
      ...(!!to && { endDate: { lte: to } }),
      ...(statuses?.length && { promotionStatus: { in: statuses } }),
      ...(types?.length && { promotionType: { in: types } }),
      ...(!!search && { OR: [{ name: { contains: search, mode: 'insensitive' } }, { code: { contains: search, mode: 'insensitive' } }] }),
    };
  }

  async findAll(platformId: number, filter?: FilterPromotionParams) {
    const {
      page, pageSize,
    } = filter;
    return this.prismaService.promotionServicePromotion.findMany({
      where: this.whereFilter(platformId, filter),
      orderBy: { id: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async countAll(platformId: number, filter?: FilterPromotionParams) {
    return this.prismaService.promotionServicePromotion.count({
      where: this.whereFilter(platformId, filter),
    });
  }

  async findPromotionById(platformId: number, id: number, include?: Prisma.PromotionServicePromotionInclude) {
    return this.prismaService.promotionServicePromotion.findUnique({
      where: { id, platformId, ...allRecordsCondition },
      include,
    });
  }

  async findPromotionByIds(platformId: number, ids: number[]) {
    return this.prismaService.promotionServicePromotion.findMany({
      where: { id: { in: ids }, platformId, ...allRecordsCondition },
    });
  }

  async findPromotionByCode(platformId: number, code: string) {
    return this.prismaService.promotionServicePromotion.findMany({
      where: { code, platformId },
    });
  }

  async createPromotion(platformId: number, data: CreateDraftPromotionDto) {
    return this.prismaService.promotionServicePromotion.create({
      data: {
        platformId,
        name: '',
        promotionType: data.promotionType,
        promotionStatus: PromotionStatus.DRAFT,
      },
    });
  }

  async updatePromotion(platformId: number, id: number, data: Prisma.PromotionServicePromotionUncheckedUpdateInput) {
    return this.txHost.tx.promotionServicePromotion.update({
      where: { id, platformId },
      data,
    });
  }

  async updateSpentAmount(platformId: number, id: number, spentAmount: number) {
    return this.txHost.tx.promotionServicePromotion.update({
      where: { id, platformId },
      data: {
        spentAmount: {
          increment: spentAmount,
        },
      },
    });
  }

  async deleteBranchConditions(platformId: number, promotionId: number) {
    return this.txHost.tx.promotionServiceBranchCondition.updateMany({
      where: { platformId, promotionId },
      data: { isActive: false },
    });
  }

  async createBranchConditions(platformId: number, promotionId: number, branchIds: number[]) {
    return this.txHost.tx.promotionServiceBranchCondition.createMany({
      data: branchIds.map((branchId) => ({ platformId, promotionId, branchId })),
    });
  }

  async deleteCustomerGroupConditions(platformId: number, promotionId: number) {
    return this.txHost.tx.promotionServiceCustomerGroupCondition.updateMany({
      where: { platformId, promotionId },
      data: { isActive: false },
    });
  }

  async createCustomerGroupConditions(platformId: number, promotionId: number, customerGroupIds: number[]) {
    return this.txHost.tx.promotionServiceCustomerGroupCondition.createMany({
      data: customerGroupIds.map((customerGroupId) => ({ platformId, promotionId, customerGroupId })),
    });
  }

  async deleteCustomerTierConditions(platformId: number, promotionId: number) {
    return this.txHost.tx.promotionServiceCustomerTierCondition.updateMany({
      where: { platformId, promotionId },
      data: { isActive: false },
    });
  }

  async createCustomerTierConditions(data: Prisma.PromotionServiceCustomerTierConditionUncheckedCreateInput[]) {
    return this.txHost.tx.promotionServiceCustomerTierCondition.createMany({
      data,
    });
  }

  async deleteAllCustomerIdConditions(platformId: number, promotionId: number) {
    return this.txHost.tx.promotionServiceCustomerIdCondition.updateMany({
      where: { platformId, promotionId },
      data: { isActive: false },
    });
  }

  async deleteCustomerIdConditions(platformId: number, promotionId: number, customerIds: number[]) {
    return this.txHost.tx.promotionServiceCustomerIdCondition.updateMany({
      where: { platformId, promotionId, customerId: { in: customerIds } },
      data: { isActive: false },
    });
  }

  async createCustomerIdConditions(data: Prisma.PromotionServiceCustomerIdConditionUncheckedCreateInput[]) {
    return this.txHost.tx.promotionServiceCustomerIdCondition.createMany({
      data,
    });
  }

  async createVouchers(vouchers: Prisma.PromotionServiceVoucherCreateManyInput[]) {
    return this.txHost.tx.promotionServiceVoucher.createMany({
      data: vouchers,
    });
  }

  async deleteVouchers(platformId: number, voucherIds: number[]) {
    return this.txHost.tx.promotionServiceVoucher.updateMany({
      where: { platformId, id: { in: voucherIds } },
      data: { isActive: false },
    });
  }

  async updateVoucher(id: number, voucher: Prisma.PromotionServiceVoucherUncheckedUpdateInput) {
    return this.txHost.tx.promotionServiceVoucher.update({
      where: { id },
      data: voucher,
    });
  }

  async cancelPromotion(platformId: number, promotionId: number) {
    return this.prismaService.promotionServicePromotion.update({
      where: { id: promotionId, platformId },
      data: { promotionStatus: PromotionStatus.CANCELED },
    });
  }

  async getPromotionById(platformId: number, promotionId: number) {
    return this.prismaService.promotionServicePromotion.findFirst({
      where: {
        id: promotionId,
        platformId,
      },
    });
  }

  async getPromotionBenefits(params: Repository.GetPromotionBenefitsParams): Promise<Repository.GetPromotionBenefitsData> {
    const benefits = await this.prismaService.promotionServiceVoucher.findMany({
      where: {
        promotionId: params.promotionId,
        platformId: params.platformId,
      },
      include: {
        gifts: true,
      },
      take: params.pageSize,
      skip: (params.page - 1) * params.pageSize,
    });

    const total = await this.countPromotionBenefits(params.platformId, params.promotionId);

    return {
      benefits,
      total,
      page: params.page,
      pageSize: params.pageSize,
    };
  }

  async getProductQuantityBenefits(params: Repository.GetPromotionBenefitsParams) {
    const start = (params.page - 1) * params.pageSize + 1;
    const end = params.page * params.pageSize;

    const benefits = await this.prismaService.$queryRaw<any[]>`
    WITH RankedData AS (
    SELECT
        *,
        ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY vouchers.created_at asc) AS row_in_group,
        DENSE_RANK() OVER (ORDER BY product_id) AS group_rank
    FROM promotion_service_vouchers vouchers
    where vouchers.promotion_id = ${params.promotionId} and vouchers.is_active = true
    ${params.productId ? Prisma.sql`AND vouchers.product_id = ${params.productId}` : Prisma.empty}
    ),
    PaginatedData AS (
    SELECT *
    FROM RankedData
      WHERE group_rank BETWEEN ${start} AND ${end}
    )
    SELECT * FROM PaginatedData
    ORDER BY product_id, row_in_group;
    `;

    const countResult = await this.prismaService.$queryRaw`
    SELECT COUNT(DISTINCT product_id) AS product_count FROM promotion_service_vouchers v WHERE v.promotion_id = ${params.promotionId};
    `;

    const total = Number(countResult[0].product_count);

    const formattedBenefits = benefits.map((benefit) => ({
      ...benefit,
      platformId: benefit.platform_id,
      promotionId: benefit.promotion_id,
      productId: benefit.product_id,
      productName: benefit.product_name,
      discountAmount: benefit.discount_amount,
      discountRate: benefit.discount_rate,
      minQuantity: benefit.min_quantity,
      maxQuantity: benefit.max_quantity,
    }));

    return {
      benefits: formattedBenefits,
      total,
      page: params.page,
      pageSize: params.pageSize,
    };
  }

  async countPromotionBenefits(platformId: number, promotionId: number) {
    return this.prismaService.promotionServiceVoucher.count({
      where: {
        promotionId,
        platformId,
      },
    });
  }

  async checkItemsQuantityDiscountBenefitExistence(platformId: number, promotionId: number, sku: string) {
    const count = await this.prismaService.promotionServiceVoucher.count({
      where: {
        platformId,
        promotionId,
        sku,
      },
    });

    return count > 0;
  }

  async createItemsQuantityDiscountBenefit(data: Repository.CreateItemsQuantityDiscountBenefitData) {
    return this.prismaService.promotionServiceVoucher.create({
      data: {
        platformId: data.platformId,
        code: 'PROMOTION', // TODO: Need to remove
        promotion: { connect: { id: data.promotionId } },
        sku: data.sku,
        productId: data.productId,
        productName: data.skuName,
        minQuantity: data.minQuantity,
        maxQuantity: data.maxQuantity,
        discountAmount: data.discountAmount,
        discountRate: data.discountRate,
      },
    });
  }

  async updatePromotionStatus(platformId: number, promotionId: number, status: PromotionStatus) {
    return this.prismaService.promotionServicePromotion.update({
      where: { id: promotionId, platformId },
      data: { promotionStatus: status },
    });
  }

  async deleteAllProductCategoryConditions(platformId: number, promotionId: number) {
    return this.txHost.tx.promotionServiceProductCategoryCondition.updateMany({
      where: { platformId, promotionId },
      data: { isActive: false },
    });
  }

  async deleteAllProductBrandConditions(platformId: number, promotionId: number) {
    return this.txHost.tx.promotionServiceProductBrandCondition.updateMany({
      where: { platformId, promotionId },
      data: { isActive: false },
    });
  }

  async deleteAllProductIdConditions(platformId: number, promotionId: number) {
    return this.txHost.tx.promotionServiceProductIdCondition.updateMany({
      where: { platformId, promotionId },
      data: { isActive: false },
    });
  }

  async createProductBrandConditions(platformId: number, promotionId: number, productBrandIds: number[]) {
    return this.txHost.tx.promotionServiceProductBrandCondition.createMany({
      data: productBrandIds.map((productBrandId) => ({ platformId, promotionId, brandId: productBrandId })),
    });
  }

  async createProductCategoryConditions(data: Prisma.PromotionServiceProductCategoryConditionUncheckedCreateInput[]) {
    return this.txHost.tx.promotionServiceProductCategoryCondition.createMany({
      data,
    });
  }

  async createProductIdConditions(data: Prisma.PromotionServiceProductIdConditionUncheckedCreateInput[]) {
    return this.txHost.tx.promotionServiceProductIdCondition.createMany({
      data,
    });
  }

  async deleteProductIdConditions(platformId: number, promotionId: number, ids: number[]) {
    return this.txHost.tx.promotionServiceProductIdCondition.updateMany({
      where: { platformId, promotionId, id: { in: ids } },
      data: { isActive: false },
    });
  }

  async getActiveVoucherByPromotionTypeAndCustomer(platformId: number, promotionType: PromotionType, customerId: number) {
    const currentDate = moment().tz(TIMEZONE_VN).toDate();
    return this.prismaService.promotionServiceVoucher.findFirst({
      where: {
        platformId,
        customerId,
        promotion: {
          promotionType,
        },
        expiredAt: {
          gt: currentDate,
          not: null,
        },
      },
    });
  }

  async getPromotionByType(platformId: number, promotionType: PromotionType) {
    return this.prismaService.promotionServicePromotion.findFirst({
      where: {
        platformId,
        promotionType,
      },
    });
  }

  async createVoucher(voucher: Prisma.PromotionServiceVoucherCreateInput) {
    return this.txHost.tx.promotionServiceVoucher.create({
      data: voucher,
    });
  }

  async getVoucherById(platformId: number, voucherId: number) {
    return this.prismaService.promotionServiceVoucher.findFirst({
      where: {
        platformId,
        id: voucherId,
      },
    });
  }

  async getVoucherByCustomerId(customerId: number) {
    return this.prismaService.promotionServiceVoucher.findFirst({
      where: {
        customerId,
        isActive: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getVouchersFromListVoucherIds(platformId: number, voucherIds: number[]) {
    return this.prismaService.promotionServiceVoucher.findMany({
      where: {
        platformId,
        id: { in: voucherIds },
        OR: [
          { isActive: true },
          {
            promotion: {
              promotionType: PromotionType.CONVERTED_FROM_LOYALTY_POINTS,
            },
          },
        ],
      },
      include: {
        promotion: true,
      },
    });
  }

  async updateVoucherStatus(platformId: number, voucherIds: number[], status: boolean) {
    return this.txHost.tx.promotionServiceVoucher.updateMany({
      where: { platformId, id: { in: voucherIds }, ...allRecordsCondition },
      data: { isActive: status },
    });
  }

  async updateVoucherExpiration(platformId: number, voucherIds: number[], date: string) {
    return this.txHost.tx.promotionServiceVoucher.updateMany({
      where: {
        platformId,
        id: { in: voucherIds },
        promotion: {
          promotionType: {
            not: {
              in: [PromotionType.PRODUCT_QUANTITY, PromotionType.PURCHASE_QUANTITY],
            },
          },
        },
        ...allRecordsCondition,
      },
      data: {
        expiredAt: new Date(date),
      },
    });
  }

}
