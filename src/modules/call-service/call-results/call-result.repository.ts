import { allRecordsCondition } from '@n-utils/common.util';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { SortOrder } from '@n-constants';
import { FilterCallResultParams } from './dto/filter-call-result.dto';
import { UpdateCallResultParams } from './dto/update-call-result.dto';

@Injectable()
export class CallResultRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async create(data: Prisma.CallServiceCallResultUncheckedCreateInput) {
    return this.prismaService.callServiceCallResult.create({
      data,
    });
  }

  async findOne(platformId: number, id: number, allRecord?: boolean) {
    return this.prismaService.callServiceCallResult.findFirst({
      where: {
        platformId,
        id,
        ...(allRecord && allRecordsCondition),
      },
    });
  }

  async findByName(platformId: number, name: string, allRecord?: boolean) {
    return this.prismaService.callServiceCallResult.findMany({
      where: {
        platformId,
        name: {
          contains: name,
          mode: 'insensitive',
        },
        ...(allRecord && allRecordsCondition),
      },
    });
  }

  async findAll(platformId: number, filter: FilterCallResultParams = {}) {
    const {
      search, isActive, page, pageSize, type,
    } = filter;

    const baseWhere: Prisma.CallServiceCallResultWhereInput = {
      platformId,
      ...(search && {
        name: {
          contains: search,
          mode: 'insensitive',
        },
      }),
      ...(isActive !== undefined ? {
        isActive,
      } : allRecordsCondition),
      ...(type && {
        OR: [
          { type },
          { type: null },
        ],
      }),
    };

    return this.prismaService.callServiceCallResult.findMany({
      where: baseWhere,
      ...(page && pageSize && {
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      orderBy: {
        createdAt: SortOrder.DESC,
      },
    });
  }

  async count(platformId: number, filter?: FilterCallResultParams) {
    const { search, isActive, type } = filter || {};

    const baseWhere: Prisma.CallServiceCallResultWhereInput = {
      platformId,
      ...(search && {
        name: {
          contains: search,
          mode: 'insensitive',
        },
      }),
      ...(isActive !== undefined ? {
        isActive,
      } : allRecordsCondition),
      ...(type && {
        OR: [
          { type },
          { type: null },
        ],
      }),
    };

    return this.prismaService.callServiceCallResult.count({
      where: baseWhere,
    });
  }

  async update(platformId: number, id: number, data: UpdateCallResultParams) {
    return this.prismaService.callServiceCallResult.update({
      where: {
        platformId,
        id,
      },
      data,
    });
  }
}
