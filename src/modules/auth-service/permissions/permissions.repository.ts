import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Repository } from './dto/repository.dto';

@Injectable()
export class PermissionsRepository {
  constructor(private readonly prisma: PrismaService) { }

  async findPermissions({
    platformId, limit, offset, screens, search,
  }: Repository.GetPermissionsParams) {
    let basedQuery = this.prisma.kysely
      .selectFrom('authServicePermissions as permission')
      .where('permission.platformId', '=', platformId);

    if (search) {
      basedQuery = basedQuery.where('permission.name', 'ilike', `%${search}%`);
    }

    if (screens && screens.length > 0) {
      basedQuery = basedQuery.where((eb) => {
        const conditions = screens.map((screen) =>
          eb('permission.screen', 'ilike', `%${screen}%`));
        return eb.or(conditions);
      });
    }

    const countResult = await basedQuery.select((eb) => eb.fn.count<bigint>('permission.id').as('count')).executeTakeFirstOrThrow();
    const permissions = await basedQuery.selectAll('permission').orderBy('permission.updatedAt desc').limit(limit).offset(offset)
      .execute();

    return {
      total: Number(countResult.count),
      permissions,
    };
  }

  async updatePermission({
    platformId, permissionId, name, description,
  }: Repository.UpdatePermissionParams) {
    const updatedPermission = await this.prisma.kysely
      .updateTable('authServicePermissions')
      .set({
        name,
        description,
      })
      .where('id', '=', permissionId)
      .where('platformId', '=', platformId)
      .returningAll()
      .executeTakeFirstOrThrow();

    return updatedPermission;
  }

  async checkPermissionsExistence(platformId: number, permissionIds: number[]): Promise<boolean> {
    const permissions = await this.prisma.kysely
      .selectFrom('authServicePermissions as permission')
      .select('id')
      .where('permission.id', 'in', permissionIds)
      .where('permission.platformId', '=', platformId)
      .execute();

    return permissions.length === permissionIds.length;
  }

  async getPermissionById(platformId: number, permissionId: number) {
    const permission = await this.prisma.kysely
      .selectFrom('authServicePermissions as permission')
      .selectAll()
      .where('permission.id', '=', permissionId)
      .where('permission.platformId', '=', platformId)
      .executeTakeFirst();

    return permission;
  }

  async checkPermissionExistenceByName(platformId: number, name: string): Promise<boolean> {
    const permissions = await this.prisma.kysely
      .selectFrom('authServicePermissions as permission')
      .select('id')
      .where('permission.name', '=', name)
      .where('permission.platformId', '=', platformId)
      .execute();

    return permissions.length > 0;
  }

  async searchScreens(search?: string): Promise<string[]> {
    let basedQuery = this.prisma.kysely
      .selectFrom('authServicePermissions as permission')
      .select('permission.screen')
      .distinctOn('permission.screen')
      .orderBy('permission.screen asc');

    if (search) {
      basedQuery = basedQuery.where('permission.screen', 'ilike', `%${search}%`);
    }

    const screensData = await basedQuery.execute();

    const duplicatedScreens = screensData
      .filter((s) => s.screen)
      .map(
        (screenData) => screenData.screen
          .replaceAll('\r', '')
          .replaceAll('\n', '')
          .split(',')
          .filter((v) => v),
      ).flat();

    return Array.from(new Set(duplicatedScreens));
  }
}
