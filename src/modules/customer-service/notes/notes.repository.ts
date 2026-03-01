import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FilterNoteDto } from './dtos/filter-note.dto';

@Injectable()
export class NotesRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async getListNote(platformId: number, offset: number, limit: number, filter: FilterNoteDto) {
    const where: Prisma.CustomerServiceNoteWhereInput = {
      platformId,
    };

    if (filter.customerId) {
      where.customerId = filter.customerId;
    }

    if (filter.creatorTitleIds && filter.creatorTitleIds.length > 0) {
      where.creatorTitleId = {
        in: filter.creatorTitleIds,
      };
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

    if (filter.creatorIds && filter.creatorIds.length > 0) {
      where.creatorId = {
        in: filter.creatorIds,
      };
    }

    return this.prismaService.customerServiceNote.findMany({
      where,
      take: limit,
      skip: offset,
      orderBy: {
        updatedAt: filter?.sortDirection === SortOrder.ASC ? SortOrder.ASC : SortOrder.DESC,
      },
      include: {
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        receivedTitles: {
          select: {
            receivedTitle: {
              select: {
                id: true,
                name: true,
                color: true,
                isActive: true,
              },
            },
          },
        },
      },
    });
  }

  async count(platformId: number, filter: FilterNoteDto): Promise<number> {
    const where: Prisma.CustomerServiceNoteWhereInput = {
      platformId,
    };

    if (filter.customerId) {
      where.customerId = filter.customerId;
    }

    if (filter.creatorTitleIds && filter.creatorTitleIds.length > 0) {
      where.creatorTitleId = {
        in: filter.creatorTitleIds,
      };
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

    if (filter.creatorIds && filter.creatorIds.length > 0) {
      where.creatorId = {
        in: filter.creatorIds,
      };
    }

    return this.prismaService.customerServiceNote.count({
      where,
    });
  }

  async create(noteCreateArgs: Prisma.CustomerServiceNoteCreateArgs) {
    return this.prismaService.customerServiceNote.create(noteCreateArgs);
  }

  async update(
    id: number,
    platformId: number,
    noteUpdateInput: Prisma.CustomerServiceNoteUncheckedUpdateInput,
  ) {
    return this.prismaService.customerServiceNote.update({
      where: {
        id,
        platformId,
      },
      data: noteUpdateInput,
    });
  }

  async getNoteById(platformId: number, id: number, include?: Prisma.CustomerServiceNoteInclude) {
    return this.prismaService.customerServiceNote.findFirst({
      where: {
        platformId,
        id,
      },
      include,
    });
  }

  async deleteNote(id: number, platformId: number) {
    return this.prismaService.customerServiceNote.update({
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
