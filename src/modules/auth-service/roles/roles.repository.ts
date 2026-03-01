import { PrismaService } from '@n-database/prisma/prisma.service';
import { Repository } from '@n-modules/auth-service/roles/dto/repository.dto';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { AuthServiceRole } from '@prisma/client';
import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres';

@Injectable()
export class RolesRepository {
  constructor(private readonly prisma: PrismaService) { }

  async createRole(params: Repository.CreateRoleParams): Promise<AuthServiceRole> {
    return this.prisma.kysely.insertInto('authServiceRoles').values({
      name: params.name,
      platformId: params.platformId,
      description: params.description,
      isActive: true,
    }).returningAll().executeTakeFirst();
  }

  async updateRole(params: Repository.UpdateRoleParams): Promise<AuthServiceRole> {
    return this.prisma.kysely.updateTable('authServiceRoles')
      .set({
        name: params.name,
        description: params.description,
        isActive: params.isActive,
      })
      .where('id', '=', params.id)
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  async findRoles({
    searchRoleName,
    take,
    skip,
    permissionIds = [],
    activeStatuses = [true],
  }: Repository.FindRolesParams) {
    let basedQuery = this.prisma.kysely
      .selectFrom('authServiceRoles as role')
      .where('role.isActive', 'in', activeStatuses);

    if (searchRoleName) {
      basedQuery = basedQuery.where('role.name', 'ilike', `%${searchRoleName}%`);
    }

    if (permissionIds.length > 0) {
      basedQuery = basedQuery
        .leftJoin('authServiceRolesPermissions as rolePermission', 'rolePermission.roleId', 'role.id')
        .where('rolePermission.permissionId', 'in', permissionIds);
    }

    const countRoleQuery = basedQuery.select((eb) => eb.fn.count<bigint>('role.id').as('totalRoles'));

    const getRolesQuery = basedQuery
      .selectAll('role')
      .select((eb) => [
        // rolePermissions
        jsonArrayFrom(
          eb.selectFrom('authServiceRolesPermissions as role_permission')
            .leftJoin('authServicePermissions as permission', 'role_permission.permissionId', 'permission.id')
            .select((eb1) => [
              // permission
              jsonObjectFrom(
                eb1.selectFrom('authServicePermissions as permission')
                  .whereRef('role_permission.permissionId', '=', 'permission.id')
                  .selectAll('permission'),
              ).as('permission'),
            ])
            .whereRef('role_permission.roleId', '=', 'role.id'),
        ).as('rolePermissions'),
      ])
      .orderBy('role.updatedAt', 'desc')
      .limit(take)
      .offset(skip);

    const countResult = await countRoleQuery.executeTakeFirstOrThrow();
    const items = await getRolesQuery.execute();

    return {
      total: countResult.totalRoles,
      roles: items,
    };
  }

  async findRoleWithPermissionById(id: number) {
    const query = this.prisma.kysely
      .selectFrom('authServiceRoles as role')
      .select((eb) => [
        // rolePermissions
        jsonArrayFrom(
          eb.selectFrom('authServiceRolesPermissions as role_permission')
            .leftJoin('authServicePermissions as permission', 'role_permission.permissionId', 'permission.id')
            .select((eb1) => [
              // permission
              jsonObjectFrom(
                eb1.selectFrom('authServicePermissions as permission')
                  .whereRef('role_permission.permissionId', '=', 'permission.id')
                  .selectAll('permission'),
              ).as('permission'),
            ])
            .whereRef('role_permission.roleId', '=', 'role.id'),
        ).as('rolePermissions'),
      ])
      .selectAll('role')
      .where('role.id', '=', id);

    return query.executeTakeFirst();
  }

  async findRoleById(platformId: number, roleId: number) {
    return this.prisma.kysely
      .selectFrom('authServiceRoles as role')
      .selectAll()
      .where('role.id', '=', roleId)
      .where('role.platformId', '=', platformId)
      .where('role.isActive', 'in', [true, false])
      .executeTakeFirst();
  }

  async getPermissionsByRoleId({ platformId, roleId }: Repository.GetPermissionsByRoleIdParams) {
    const permissions = await this.prisma.kysely
      .selectFrom('authServicePermissions as p')
      .selectAll('p')
      .leftJoin('authServiceRolesPermissions as rp', 'rp.permissionId', 'p.id')
      .where('p.platformId', '=', platformId)
      .where('rp.roleId', '=', roleId)
      .execute();

    return permissions;
  }

  async addPermissionsToRole(params: Repository.AddPermissionsToRoleParams): Promise<void> {
    await this.prisma.kysely
      .insertInto('authServiceRolesPermissions')
      .values(
        params.permissionIds.map((permissionId) => ({
          roleId: params.roleId,
          platformId: params.platformId,
          permissionId,
        })),
      ).execute();
  }

  async removePermissionsFromRole(params: Repository.RemovePermissionsFromRoleParams): Promise<void> {
    await this.prisma.kysely
      .deleteFrom('authServiceRolesPermissions')
      .where('roleId', '=', params.roleId)
      .where('platformId', '=', params.platformId)
      .where('permissionId', 'in', params.permissionIds)
      .execute();
  }

  async addUsersToRole(params: Repository.AddUsersToRoleParams): Promise<void> {
    await this.prisma.kysely
      .insertInto('authServiceUsersRoles')
      .values(
        params.userIds.map((userId) => ({
          userId,
          roleId: params.roleId,
          platformId: params.platformId,
        })),
      )
      .onConflict((eb) => eb.doNothing())
      .execute();
  }

  async removeUsersFromRole(params: Repository.AddUsersToRoleParams): Promise<void> {
    await this.prisma.kysely
      .deleteFrom('authServiceUsersRoles')
      .where('platformId', '=', params.platformId)
      .where('roleId', '=', params.roleId)
      .where('platformId', '=', params.platformId)
      .where('userId', 'in', params.userIds)
      .execute();
  }

  async checkRoleExistence(platformId: number, id: number): Promise<boolean> {
    const role = await this.prisma.kysely
      .selectFrom('authServiceRoles as r')
      .select('r.id')
      .where('r.id', '=', id)
      .where('r.platformId', '=', platformId)
      .executeTakeFirst();

    return !!role;
  }

  async checkRolesExistence(ids: number[], platformId: number): Promise<boolean> {
    const roles = await this.prisma.authServiceRole.findMany({
      select: {
        id: true,
      },
      where: {
        id: {
          in: ids,
        },
        platformId,
      },
    });

    return roles.length === ids.length;
  }

  async checkRoleExistenceByName(platformId: number, name: string): Promise<boolean> {
    const role = await this.prisma.kysely
      .selectFrom('authServiceRoles as r')
      .select('r.id')
      .where('r.name', '=', name)
      .where('r.platformId', '=', platformId)
      .executeTakeFirst();

    return !!role;
  }

  async softDelete(id: number): Promise<AuthServiceRole> {
    return this.prisma.authServiceRole.delete({ where: { id } });
  }

  async getListRolesByIds(platformId: number, ids: number[]) {
    return this.prisma.authServiceRole.findMany({
      where: {
        platformId,
        id: { in: ids },
        ...allRecordsCondition,
      },
    });
  }
}
