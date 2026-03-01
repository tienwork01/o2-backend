import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FilterNoteParams } from './dtos/filter-note.dto';

@Injectable()
export class NoteRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async getListNote(platformId: number, offset: number, limit: number, filter: FilterNoteParams) {
    const where: Prisma.ClinicServiceNoteWhereInput = {
      platformId,
    };

    if (filter.visitId) {
      where.visitId = filter.visitId;
    }

    if (filter.customerId) {
      where.visit = { customerId: filter.customerId };
    }

    if (filter.receivedTitleIds && filter.receivedTitleIds.length > 0) {
      where.receivedTitles = {
        some: {
          receivedTitleId: {
            in: filter.receivedTitleIds,
          },
        },
      };
    }

    return this.prismaService.clinicServiceNote.findMany({
      where,
      take: limit,
      skip: offset,
      orderBy: {
        updatedAt: SortOrder.DESC,
      },
      select: {
        id: true,
        note: true,
        visitId: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        creatorId: true,
        creatorName: true,
        creatorPhone: true,
        isResolved: true,
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        receivedTitles: {
          include: {
            receivedTitle: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
          },
        },
      },
    });
  }

  async count(platformId: number, filter: FilterNoteParams): Promise<number> {
    const where: Prisma.ClinicServiceNoteWhereInput = {
      platformId,
    };

    if (filter.visitId) {
      where.visitId = filter.visitId;
    }

    if (filter.customerId) {
      where.visit = { customerId: filter.customerId };
    }

    if (filter.receivedTitleIds && filter.receivedTitleIds.length > 0) {
      where.receivedTitles = {
        some: {
          receivedTitleId: {
            in: filter.receivedTitleIds,
          },
        },
      };
    }

    return this.prismaService.clinicServiceNote.count({
      where,
    });
  }

  async create(noteCreateArgs: Prisma.ClinicServiceNoteCreateArgs) {
    return this.prismaService.clinicServiceNote.create(noteCreateArgs);
  }

  async findByIds(platformId: number, ids: number[]) {
    return this.prismaService.clinicServiceNote.findMany({
      where: {
        platformId,
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
        visitId: true,
        note: true,
        isResolved: true,
      },
    });
  }

  async update(
    id: number,
    platformId: number,
    noteUpdateInput: Prisma.ClinicServiceNoteUncheckedUpdateInput,
  ) {
    return this.prismaService.clinicServiceNote.update({
      where: {
        id,
        platformId,
      },
      data: noteUpdateInput,
    });
  }

  async getNoteById(platformId: number, id: number, include?: Prisma.ClinicServiceNoteInclude) {
    return this.prismaService.clinicServiceNote.findFirst({
      where: {
        platformId,
        id,
      },
      include,
    });
  }

  async deleteNote(id: number, platformId: number) {
    return this.prismaService.clinicServiceNote.update({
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
