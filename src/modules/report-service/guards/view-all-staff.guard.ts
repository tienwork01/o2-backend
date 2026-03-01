import { CACHE_CONSTANT, Permission } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { Cache } from 'cache-manager';

@Injectable()
export class ViewAllStaffGuard {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  async hasViewAllStaffPermission(userId: number): Promise<boolean> {
    const cacheKey = `${CACHE_CONSTANT.USER_PERMISSIONS}${userId}`;
    let userPermissions = await this.cacheManager.get<string[]>(cacheKey);

    if (!userPermissions) {
      userPermissions = (await this.prisma.kysely
        .selectFrom('authServicePermissions as permissions')
        .select('permissions.code')
        .leftJoin(
          'authServiceRolesPermissions as rolesPermissions',
          'permissions.id',
          'rolesPermissions.permissionId',
        )
        .leftJoin(
          'authServiceRoles as roles',
          'rolesPermissions.roleId',
          'roles.id',
        )
        .leftJoin(
          'authServiceUsersRoles as usersRoles',
          'usersRoles.roleId',
          'roles.id',
        )
        .leftJoin(
          'authServiceUsers as users',
          'users.id',
          'usersRoles.userId',
        )
        .where('users.id', '=', Number(userId))
        .distinct()
        .execute()).map((item) => item.code);

      await this.cacheManager.set(cacheKey, userPermissions, { ttl: 3600 });
    }

    return !!userPermissions?.includes(Permission.VIEW_ALL_STAFF_REPORTS);
  }
}
