import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { FilterEvaluationMetricDto } from './dto/filter-evaluation-metric';

@Injectable()
export class EvaluationMetricsRepository {
  constructor(private readonly prisma: PrismaService, private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) { }

  async findAll(platformId: number, filter: FilterEvaluationMetricDto) {
    const { search } = filter;

    return this.prisma.leadServiceEvaluationMetric.findMany({
      where: {
        AND: [
          { platformId },
          ...(search ? [{
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { indicators: { some: { name: { contains: search, mode: 'insensitive' as const } } } },
            ],
          }] : []),
          allRecordsCondition,
        ],
      },
      include: {
        indicators: {
          where: {
            ...allRecordsCondition,
            ...(search && { name: { contains: search, mode: 'insensitive' } }),
          },
          orderBy: {
            id: 'asc',
          },
        },
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  async createEvaluationMetric(data: Prisma.LeadServiceEvaluationMetricUncheckedCreateInput) {
    return this.prisma.leadServiceEvaluationMetric.create({
      data,
    });
  }

  async deleteEvaluationMetricById(platformId: number, id: number) {
    return this.prisma.leadServiceEvaluationMetric.delete({
      where: { id, platformId },
    });
  }

  async findEvaluationMetricById(platformId: number, id: number) {
    return this.prisma.leadServiceEvaluationMetric.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async updateEvaluationMetricById(platformId: number, id: number, data: Prisma.LeadServiceEvaluationMetricUncheckedUpdateInput) {
    return this.prisma.leadServiceEvaluationMetric.update({
      where: { id, platformId },
      data,
    });
  }

  async findEvaluationMetricByName(platformId: number, name: string) {
    return this.prisma.leadServiceEvaluationMetric.findFirst({
      where: { name, platformId, ...allRecordsCondition },
    });
  }

  async createEvaluationMetricIndicator(data: Prisma.LeadServiceEvaluationMetricIndicatorUncheckedCreateInput) {
    return this.prisma.leadServiceEvaluationMetricIndicator.create({
      data,
    });
  }

  async deleteEvaluationMetricIndicatorById(platformId: number, id: number) {
    return this.prisma.leadServiceEvaluationMetricIndicator.delete({
      where: { id, platformId },
    });
  }

  async updateEvaluationMetricIndicatorById(platformId: number, id: number, data: Prisma.LeadServiceEvaluationMetricIndicatorUncheckedUpdateInput) {
    return this.prisma.leadServiceEvaluationMetricIndicator.update({
      where: { id, platformId },
      data,
    });
  }

  async findEvaluationMetricIndicatorById(platformId: number, id: number) {
    return this.txHost.tx.leadServiceEvaluationMetricIndicator.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async findEvaluationMetricIndicatorByNameAndMetricId(platformId: number, name: string, metricId: number) {
    return this.prisma.leadServiceEvaluationMetricIndicator.findFirst({
      where: {
        name,
        platformId,
        metricId,
      },
    });
  }
}
