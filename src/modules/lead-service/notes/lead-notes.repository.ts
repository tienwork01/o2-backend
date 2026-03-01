import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FilterLeadNoteDto } from './dtos/filter-note.dto';

@Injectable()
export class LeadNoteRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async getListNote(platformId: number, offset: number, limit: number, filter: FilterLeadNoteDto) {
    const { leadId } = filter;

    return this.prismaService.leadServiceNote.findMany({
      where: {
        platformId,
        leadId,
      },
      take: limit,
      skip: offset,
      orderBy: {
        id: SortOrder.DESC,
      },
    });
  }

  async count(platformId: number, filter: FilterLeadNoteDto) {
    const { leadId } = filter;
    return this.prismaService.leadServiceNote.count({
      where: {
        platformId,
        leadId,
      },
    });
  }

  async create(noteCreateArgs: Prisma.LeadServiceNoteCreateArgs) {
    return this.prismaService.leadServiceNote.create(noteCreateArgs);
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
    noteUpdateInput: Prisma.LeadServiceNoteUncheckedUpdateInput,
  ) {
    return this.prismaService.leadServiceNote.update({
      where: {
        id,
        platformId,
      },
      data: noteUpdateInput,
    });
  }

  async getNoteById(platformId: number, id: number, include?: Prisma.LeadServiceNoteInclude) {
    return this.prismaService.leadServiceNote.findFirst({
      where: {
        platformId,
        id,
      },
      include,
    });
  }

  async deleteNote(id: number, platformId: number) {
    return this.prismaService.leadServiceNote.update({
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
