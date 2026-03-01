import { allRecordsCondition } from '@n-utils/common.util';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { FilterAssignedTitleParams } from './dto/filter-assigned-title.dto';
import { UpdateAssignedTitleParams } from './dto/update-assigned-title.dto';
import { SortOrder } from '../../../constants';

@Injectable()
export class AssignedTitleRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async create(data: Prisma.CallServiceAssignedTitleUncheckedCreateInput) {
    return this.prismaService.callServiceAssignedTitle.create({
      data,
    });
  }

  async findOne(platformId: number, id: number, allRecord?: boolean) {
    return this.prismaService.callServiceAssignedTitle.findFirst({
      where: {
        platformId,
        id,
        ...(allRecord && allRecordsCondition),
      },
    });
  }

  async findByTitle(platformId: number, titleId: number, allRecord?: boolean) {
    return this.prismaService.callServiceAssignedTitle.findMany({
      where: {
        platformId,
        titleId,
        ...(allRecord && allRecordsCondition),
      },
    });
  }

  async findAll(platformId: number, filter: FilterAssignedTitleParams = {}) {
    const {
      search, isActive, page, pageSize,
    } = filter;

    return this.prismaService.callServiceAssignedTitle.findMany({
      where: {
        platformId,
        ...(search && {
          title: {
            name: {
              contains: search,
              mode: 'insensitive',
            },
          },
        }),
        ...(isActive !== undefined ? {
          isActive,
        } : allRecordsCondition),
      },
      include: {
        title: true,
      },
      ...(page && pageSize && {
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      orderBy: {
        createdAt: SortOrder.DESC,
      },
    });
  }

  async count(platformId: number, filter?: FilterAssignedTitleParams) {
    const { search, isActive } = filter;
    return this.prismaService.callServiceAssignedTitle.count({
      where: {
        platformId,
        ...(search && {
          title: {
            name: {
              contains: search,
              mode: 'insensitive',
            },
          },
        }),
        ...(isActive !== undefined ? {
          isActive,
        } : allRecordsCondition),
      },
    });
  }

  async update(platformId: number, id: number, data: UpdateAssignedTitleParams) {
    return this.prismaService.callServiceAssignedTitle.update({
      where: {
        platformId,
        id,
      },
      data,
    });
  }
}
