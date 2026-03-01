import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SortOrder } from '@n-constants';
import { FilterVipConsultationDto } from './dtos/filter-vip-consultations.dto';

@Injectable()
export class VipConsultationRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async create(consultingVipCreateArgs: Prisma.ReportServiceVipConsultationCreateArgs) {
    return this.prismaService.reportServiceVipConsultation.create(consultingVipCreateArgs);
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.reportServiceVipConsultation.findFirst({
      where: {
        platformId,
        id,
      },
    });
  }

  async count(platformId: number, filter: FilterVipConsultationDto): Promise<number> {
    const where: Prisma.ReportServiceVipConsultationWhereInput = {
      platformId,
    };

    if (filter.customerId) {
      where.customerId = filter.customerId;
    }

    if (filter.creatorIds && filter.creatorIds.length > 0) {
      where.creatorId = {
        in: filter.creatorIds,
      };
    }

    return this.prismaService.reportServiceVipConsultation.count({
      where,
    });
  }

  async getList(platformId: number, offset: number, limit: number, filter: FilterVipConsultationDto) {
    const where: Prisma.ReportServiceVipConsultationWhereInput = {
      platformId,
    };

    if (filter.customerId) {
      where.customerId = filter.customerId;
    }

    if (filter.creatorIds && filter.creatorIds.length > 0) {
      where.creatorId = {
        in: filter.creatorIds,
      };
    }

    return this.prismaService.reportServiceVipConsultation.findMany({
      where,
      include: {
        creatorTitle: true,
        serviceType: true,
      },
      take: limit,
      skip: offset,
      orderBy: {
        updatedAt: filter?.sortDirection === SortOrder.ASC ? SortOrder.ASC : SortOrder.DESC,
      },
    });
  }

  async update(
    id: number,
    platformId: number,
    consultingVipUpdateInput: Prisma.ReportServiceVipConsultationUncheckedUpdateInput,
  ) {
    return this.prismaService.reportServiceVipConsultation.update({
      where: {
        id,
        platformId,
      },
      data: consultingVipUpdateInput,
    });
  }

  async delete(id: number, platformId: number) {
    return this.prismaService.reportServiceVipConsultation.update({
      where: {
        id,
        platformId,
      },
      data: {
        isActive: false,
      },
    });
  }

  async checkVipConsultationExistence(
    platformId: number,
    customerId: number,
    creatorId: number,
    serviceTypeCode: string,
  ) {
    const vipConsultation = await this.prismaService.reportServiceVipConsultation.findFirst({
      where: {
        platformId,
        customerId,
        creatorId,
        serviceTypeCode,
      },
    });

    return !!vipConsultation;
  }
}
