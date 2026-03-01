import { CACHE_CONSTANT, Errors, PermissionType } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { BaseException } from '@n-exceptions';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  CanActivate, ExecutionContext, Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Cache } from 'cache-manager';

export const getCacheKey = (userId: number) => `${CACHE_CONSTANT.USER_PERMISSIONS}${userId}`;

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private prisma: PrismaService,
    private reflector: Reflector,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.get<PermissionType[]>(
      'permissions',
      context.getHandler(),
    );

    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const { user } = request;
    const userId = user.id;

    const hasPermission = await this.matchPermissions(userId, requiredPermissions);
    if (!hasPermission) {
      throw new BaseException(Errors.AUTH.ROLE_NOT_PERMIT);
    }

    return hasPermission;
  }

  async checkPermissions(
    userId: number,
    permissionsToCheck: PermissionType[],
  ): Promise<boolean> {
    if (!userId || !permissionsToCheck || permissionsToCheck.length === 0) {
      return false;
    }

    return this.matchPermissions(userId, permissionsToCheck);
  }

  private async matchPermissions(
    userId: number,
    permissionToCheck: PermissionType[],
  ): Promise<boolean> {
    const cacheKey = getCacheKey(userId);

    let userPermissions: any = null;

    try {
      userPermissions = await Promise.race([
        this.cacheManager.get<string[]>(cacheKey),
        new Promise((resolve) => setTimeout(() => resolve(null), 200)),
      ]);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(error);
    }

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

      try {
        await Promise.race([
          this.cacheManager.set(cacheKey, userPermissions, { ttl: 86400 }),
          new Promise((resolve) => setTimeout(() => resolve(null), 200)),
        ]);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.log(error);
      }
    }

    const hasPermission = permissionToCheck.some((permission) =>
      userPermissions.includes(permission));

    return hasPermission;
  }
}
