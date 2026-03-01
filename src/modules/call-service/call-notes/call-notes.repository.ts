import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { FilterNoteParams } from './dtos/filter-note.dto';

@Injectable()
export class CallNoteRepository {
  constructor(private readonly prismaService: PrismaService, private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) { }

  async getListNote(platformId: number, offset: number, limit: number, filter: FilterNoteParams) {
    const where: Prisma.CallServiceNoteWhereInput = {
      platformId,
    };

    if (filter.customerId) {
      where.customerId = filter.customerId;
    }

    return this.prismaService.callServiceNote.findMany({
      where,
      include: {
        result: true,
      },
      take: limit,
      skip: offset,
      orderBy: {
        createdAt: SortOrder.DESC,
      },
    });
  }

  async count(platformId: number, filter: FilterNoteParams): Promise<number> {
    const where: Prisma.CallServiceNoteWhereInput = {
      platformId,
    };
    if (filter.customerId) {
      where.customerId = filter.customerId;
    }

    return this.prismaService.callServiceNote.count({
      where,
    });
  }

  async create(noteCreateArgs: Prisma.CallServiceNoteUncheckedCreateInput) {
    return this.txHost.tx.callServiceNote.create({
      data: noteCreateArgs,
    });
  }

  async findByIds(platformId: number, ids: number[]) {
    return this.prismaService.callServiceNote.findMany({
      where: {
        platformId,
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
        note: true,
      },
    });
  }

  async update(
    platformId: number,
    id: number,
    noteUpdateInput: Prisma.CallServiceNoteUncheckedUpdateInput,
  ) {
    return this.txHost.tx.callServiceNote.update({
      where: {
        id,
        platformId,
      },
      data: noteUpdateInput,
    });
  }

  async getNoteById(platformId: number, id: number, include?: Prisma.CallServiceNoteInclude) {
    return this.prismaService.callServiceNote.findFirst({
      where: {
        platformId,
        id,
      },
      include,
    });
  }

  async getNoteByCallLogId(platformId: number, callLogId: number) {
    return this.prismaService.callServiceNote.findFirst({
      where: { platformId, callLogId },
    });
  }

  async deleteNote(platformId: number, id: number) {
    return this.prismaService.callServiceNote.update({
      where: {
        id,
        platformId,
      },
      data: {
        isActive: false,
      },
    });
  }

  async deleteMany(platformId: number, callLogId: number) {
    return this.txHost.tx.callServiceNote.deleteMany({
      where: { platformId, callLogId },
    });
  }
}
