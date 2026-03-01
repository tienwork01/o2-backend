import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { ReportMetabaseType } from '@prisma/client';

@Injectable()
export class ReportMetabaseRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async getList(platformId: number, roleIds: number[]) {
    return this.prismaService.reportServiceMetabase.findMany({
      where: {
        platformId,
        roles: { some: { roleId: { in: roleIds } } },
      },
    });
  }

  async updatePermission(platformId: number, metabaseId: number, roles: { id: number, name: string }[], type: ReportMetabaseType) {
    return this.prismaService.reportServiceMetabase.upsert({
      where: { platformId_metabaseId_type: { platformId, metabaseId, type } },
      update: {
        type,
        roles: {
          deleteMany: {},
          createMany: { data: roles.map((role) => ({ platformId, roleId: role.id, roleName: role.name })) },
        },
      },
      create: {
        platformId,
        metabaseId,
        type,
        roles: { createMany: { data: roles.map((role) => ({ platformId, roleId: role.id, roleName: role.name })) } },
      },
    });
  }

  async getRoles(platformId: number, metabaseId: number, type: ReportMetabaseType) {
    return this.prismaService.reportServiceMetabaseRole.findMany({
      where: {
        platformId,
        reportMetabase: {
          metabaseId,
          type,
        },
      },
    });
  }
}
