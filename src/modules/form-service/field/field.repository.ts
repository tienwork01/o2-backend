import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import type { Prisma } from '@prisma/client';

@Injectable()
export class FieldRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async findByLabel(platformId: number, label: string) {
    return this.prismaService.formServiceField.findFirst({
      where: {
        platformId,
        label,
      },
    });
  }

  async findByLabelAndForm(platformId: number, formName: string, label: string) {
    return this.prismaService.formServiceField.findFirst({
      where: {
        platformId,
        label,
        form: {
          name: formName,
        },
      },
    });
  }

  async inactiveByLabel(platformId: number, id: number) {
    return this.prismaService.formServiceField.update({
      where: {
        platformId,
        id,
      },
      data: {
        isActive: false,
      },
    });
  }

  async create(data: Prisma.FormServiceFieldUncheckedCreateInput) {
    return this.prismaService.formServiceField.create({ data });
  }

  async findByIds(ids: number[]) {
    return this.prismaService.formServiceField.findMany({
      where: {
        id: {
          in: ids,
        },
      },
    });
  }
}
