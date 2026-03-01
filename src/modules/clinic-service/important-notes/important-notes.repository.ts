import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SortOrder } from '@n-constants';
import { FilterImportantNoteParams } from './dtos/filter-important-note.dto';

@Injectable()
export class ImportantNoteRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async create(importantNoteCreateArgs: Prisma.ClinicServiceImportantNoteCreateArgs) {
    return this.prismaService.clinicServiceImportantNote.create(importantNoteCreateArgs);
  }

  async count(platformId: number, filter: FilterImportantNoteParams): Promise<number> {
    const where: Prisma.ClinicServiceImportantNoteWhereInput = {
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

    return this.prismaService.clinicServiceImportantNote.count({
      where,
    });
  }

  async getList(platformId: number, offset: number, limit: number, filter: FilterImportantNoteParams) {
    const where: Prisma.ClinicServiceImportantNoteWhereInput = {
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

    return this.prismaService.clinicServiceImportantNote.findMany({
      where,
      take: limit,
      skip: offset,
      orderBy: {
        updatedAt: filter?.sortDirection === SortOrder.ASC ? SortOrder.ASC : SortOrder.DESC,
      },
    });
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.clinicServiceImportantNote.findFirst({
      where: {
        platformId,
        id,
      },
    });
  }

  async update(
    id: number,
    platformId: number,
    importantNoteUpdateInput: Prisma.ClinicServiceImportantNoteUncheckedUpdateInput,
  ) {
    return this.prismaService.clinicServiceImportantNote.update({
      where: {
        id,
        platformId,
      },
      data: importantNoteUpdateInput,
    });
  }

  async delete(id: number, platformId: number) {
    return this.prismaService.clinicServiceImportantNote.update({
      where: {
        id,
        platformId,
      },
      data: {
        isActive: false,
      },
    });
  }
}
