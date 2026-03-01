import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { OrderByDirectionExpression, sql } from 'kysely';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterReviewsDto, FilterReviewsParams } from './dto/filter-review.dto';

@Injectable()
export class ReviewRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  private queryFilter(platformId: number, filter: FilterReviewsParams, isExport: boolean = false) {
    const {
      search, customerId, type, branchIds, productServiceIds, refCategoryIds, refIds, visitDateFrom, visitDateTo, reviewDateFrom, reviewDateTo, ratings,
    } = filter;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    return prisma.kysely.selectFrom('clinicServiceReviews as reviews')
      .leftJoin('clinicServiceCategories as productService', 'productService.id', 'reviews.productServiceId')
      .leftJoin('clinicServiceCategories as refCategory', 'refCategory.id', 'reviews.refCategoryId')
      .leftJoin('clinicServiceCategories as branch', 'branch.id', 'reviews.branchId')
      .where('reviews.platformId', '=', platformId)
      .$if(!!customerId, (qb) =>
        qb.where('reviews.customerId', '=', customerId))
      .$if(!!type, (qb) =>
        qb.where(sql<string>`CAST(reviews.type AS TEXT)`, '=', type))
      .$if(!!branchIds && branchIds.length > 0, (qb) =>
        qb.where('reviews.branchId', 'in', branchIds))
      .$if(!!productServiceIds && productServiceIds.length > 0, (qb) =>
        qb.where('reviews.productServiceId', 'in', productServiceIds))
      .$if(!!refCategoryIds && refCategoryIds.length > 0, (qb) =>
        qb.where('reviews.refCategoryId', 'in', refCategoryIds))
      .$if(!!refIds && refIds.length > 0, (qb) =>
        qb.where('reviews.refId', 'in', refIds))
      .$if(!!ratings && ratings.length > 0, (qb) =>
        qb.where('reviews.rating', 'in', ratings))
      .$if(!!visitDateFrom, (qb) =>
        qb.where('reviews.createdAt', '>=', visitDateFrom))
      .$if(!!visitDateTo, (qb) =>
        qb.where('reviews.createdAt', '<=', visitDateTo))
      .$if(!!reviewDateFrom, (qb) =>
        qb.where('reviews.createdAt', '>=', reviewDateFrom))
      .$if(!!reviewDateTo, (qb) =>
        qb.where('reviews.createdAt', '<=', reviewDateTo))
      .$if(!!search, (qb) =>
        qb.where((eb) => eb.or([
          eb('reviews.customerName', 'ilike', `%${search}%`),
          eb('reviews.customerPhone', 'ilike', `%${search}%`),
          ...(!Number.isNaN(Number(search)) ? [eb('reviews.customerId', '=', Number(search))] : []),
        ])));
  }

  async findAll(platformId: number, filter: FilterReviewsParams) {
    const { page, pageSize, sortDirection } = filter;
    return this.queryFilter(platformId, filter, false)
      .selectAll('reviews')
      .select(['productService.name as productServiceName', 'productService.color as productServiceColor'])
      .select(['refCategory.name as refCategoryName', 'refCategory.color as refCategoryColor'])
      .select(['branch.name as branchName', 'branch.id as branchId', 'branch.color as branchColor'])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      .$if(!!sortDirection, (qb) =>
        qb.orderBy('reviews.createdAt', sortDirection as OrderByDirectionExpression))
      .$if(!sortDirection, (qb) =>
        qb.orderBy('reviews.id desc'))
      .execute();
  }

  async count(platformId: number, filter: FilterReviewsDto) {
    return this.queryFilter(platformId, filter, false)
      .select(({ fn }) => fn.count<number>('reviews.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async getSumRating(platformId: number, filter: FilterReviewsDto) {
    return this.queryFilter(platformId, filter, false)
      .select(({ fn }) => fn.sum<number>('reviews.rating').as('sumRating'))
      .executeTakeFirstOrThrow();
  }

  async export(platformId: number, filter: FilterReviewsDto, limit: number, offset: number) {
    return this.queryFilter(platformId, filter, true)
      .selectAll('reviews')
      .select(['productService.name as productServiceName', 'productService.color as productServiceColor'])
      .select(['refCategory.name as refCategoryName', 'refCategory.color as refCategoryColor'])
      .select(['branch.name as branchName', 'branch.id as branchId', 'branch.color as branchColor'])
      .offset(offset)
      .limit(limit)
      .execute();
  }

  async create(data: Prisma.ClinicServiceReviewUncheckedCreateInput[]) {
    return this.prismaService.clinicServiceReview.createMany({
      data,
    });
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.clinicServiceReview.findUnique({
      where: {
        platformId,
        id,
      },
    });
  }

  async getByVisitId(platformId: number, visitId: number) {
    return this.prismaService.clinicServiceReview.findMany({
      where: {
        platformId,
        visitId,
      },
    });
  }
}
