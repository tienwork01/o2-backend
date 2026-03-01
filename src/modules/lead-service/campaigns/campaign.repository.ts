import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { CampaignChannel, Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterCampaignDto } from './dto/filter-campaign';

@Injectable()
export class CampaignsRepository {
  constructor(private readonly prisma: PrismaService) { }

  private whereCondition(platformId: number, filter: FilterCampaignDto): Prisma.LeadServiceCampaignWhereInput {
    const { search, channels } = filter;

    const conditions: Prisma.LeadServiceCampaignWhereInput = {
      platformId,
      ...(channels && { channel: { in: channels } }),
      ...allRecordsCondition,
    };

    if (search) {
      conditions.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    return conditions;
  }

  async findAll(platformId: number, filter: FilterCampaignDto) {
    const { page, pageSize } = filter;

    return this.prisma.leadServiceCampaign.findMany({
      where: this.whereCondition(platformId, filter),
      orderBy: {
        id: 'desc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterCampaignDto) {
    return this.prisma.leadServiceCampaign.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async create(data: Prisma.LeadServiceCampaignUncheckedCreateInput) {
    return this.prisma.leadServiceCampaign.create({
      data,
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceCampaign.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async update(platformId: number, id: number, data: Prisma.LeadServiceCampaignUncheckedUpdateInput) {
    return this.prisma.leadServiceCampaign.update({
      where: { id, platformId },
      data,
    });
  }

  async findByNameAndChannel(platformId: number, name: string, channel: CampaignChannel) {
    return this.prisma.leadServiceCampaign.findFirst({
      where: { name, platformId, channel },
    });
  }
}
