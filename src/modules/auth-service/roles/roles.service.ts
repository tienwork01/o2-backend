import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { getCacheKey } from '@n-guards/permission.guard';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { Cache } from 'cache-manager';
import { PermissionsRepository } from '../permissions/permissions.repository';
import { UsersRepository } from '../users/users.repository';
import {
  CreateRoleDto,
  FilterRoleDto,
  SearchRoleDto,
  UpdateRoleDto,
} from './dto';
import { RolesRepository } from './roles.repository';

@Injectable()
export class RolesService {
  constructor(
    private readonly rolesRepository: RolesRepository,
    private readonly permissionsRepository: PermissionsRepository,
    private readonly usersRepository: UsersRepository,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  async createRole(createRoleDto: CreateRoleDto, platformId: number) {
    const nameExists = await this.rolesRepository.checkRoleExistenceByName(platformId, createRoleDto.name);
    if (nameExists) {
      throw new BaseException(Errors.ROLE.ROLE_NAME_EXISTS);
    }

    return this.rolesRepository.createRole({
      platformId,
      name: createRoleDto.name,
      description: createRoleDto.description,
    });
  }

  async updateRole(id: number, platformId: number, updateRoleDto: UpdateRoleDto) {
    const role = await this.rolesRepository.findRoleById(platformId, id);
    if (!role) {
      throw new BaseException(Errors.ROLE.ROLE_NOT_FOUND);
    }

    if (role.name !== updateRoleDto.name) {
      const nameExists = await this.rolesRepository.checkRoleExistenceByName(platformId, updateRoleDto.name);
      if (nameExists) {
        throw new BaseException(Errors.ROLE.ROLE_NAME_EXISTS);
      }
    }

    return this.rolesRepository.updateRole({
      id,
      platformId,
      name: updateRoleDto.name,
      description: updateRoleDto.description,
      isActive: updateRoleDto.isActive,
    });
  }

  async getRoles(
    page?: number,
    pageSize?: number,
    search?: SearchRoleDto,
    filter?: FilterRoleDto,
  ) {
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const { roles, total } = await this.rolesRepository.findRoles({
      searchRoleName: search?.search,
      take: limit,
      skip: offset,
      permissionIds: filter?.permissionIds,
      activeStatuses: filter.isActive === undefined ? [true, false] : [filter.isActive],
    });

    const result = roles?.map((role) => {
      const { rolePermissions, ...rest } = role;

      const permissions = rolePermissions?.map(
        (rolePermission) => rolePermission.permission,
      );

      return {
        ...rest,
        permissions,
      };
    });

    return {
      page,
      pageSize: limit,
      totalPage: Math.ceil(Number(total) / limit),
      count: total,
      items: result,
    };
  }

  getRoleById(id: number) {
    return this.rolesRepository.findRoleWithPermissionById(id);
  }

  deleteRole(id: number) {
    return this.rolesRepository.softDelete(id);
  }

  async addUsersToRole(platformId: number, roleId: number, userIds: number[]) {
    await this.checkValidRole(platformId, roleId);
    await this.checkValidUsers(platformId, userIds);

    await this.rolesRepository.addUsersToRole({
      platformId,
      roleId,
      userIds,
    });

    userIds.forEach((userId) => {
      this.cacheManager.del(getCacheKey(userId));
    });
  }

  async removeUsersFromRole(platformId: number, roleId: number, userIds: number[]) {
    await this.checkValidRole(platformId, roleId);
    await this.checkValidUsers(platformId, userIds);

    await this.rolesRepository.removeUsersFromRole({
      platformId,
      roleId,
      userIds,
    });

    await userIds.map((userId) => this.cacheManager.del(getCacheKey(userId)));
  }

  async getPermissionsByRoleId(platformId: number, roleId: number) {
    await this.checkValidRole(platformId, roleId);

    return this.rolesRepository.getPermissionsByRoleId({
      platformId,
      roleId,
    });
  }

  async addPermissionsToRole(platformId: number, roleId: number, permissionIds: number[]) {
    await this.checkValidRole(platformId, roleId);
    await this.checkValidPermissions(platformId, permissionIds);

    await this.rolesRepository.addPermissionsToRole({
      platformId,
      roleId,
      permissionIds,
    });

    // Get all users who have this role and delete their cache
    // In case large number of users, it leads to performance issue
    const { users } = await this.usersRepository.findListUser({ platformId, roleIds: [roleId] });
    await users.map((user) => this.cacheManager.del(getCacheKey(user.id)));
  }

  async removePermissionsFromRole(platformId: number, roleId: number, permissionIds: number[]) {
    await this.checkValidRole(platformId, roleId);
    await this.checkValidPermissions(platformId, permissionIds);

    await this.rolesRepository.removePermissionsFromRole({
      platformId,
      roleId,
      permissionIds,
    });

    // Get all users who have this role and delete their cache
    // In case large number of users, it leads to performance issue
    const { users } = await this.usersRepository.findListUser({ platformId, roleIds: [roleId] });
    await users.map((user) => this.cacheManager.del(getCacheKey(user.id)));
  }

  private async checkValidRole(platformId: number, roleId: number): Promise<void> {
    const isExists = await this.rolesRepository.checkRoleExistence(platformId, roleId);
    if (!isExists) {
      throw new BaseException(Errors.ROLE.ROLE_NOT_FOUND);
    }
  }

  private async checkValidUsers(platformId: number, userIds: number[]): Promise<void> {
    const isExists = await this.usersRepository.checkUsersExistence(platformId, userIds);
    if (!isExists) {
      throw new BaseException(Errors.USER.USER_NOT_FOUND);
    }
  }

  private async checkValidPermissions(platformId: number, permissionIds: number[]): Promise<void> {
    const isExists = await this.permissionsRepository.checkPermissionsExistence(platformId, permissionIds);
    if (!isExists) {
      throw new BaseException(Errors.PERMISSION.PERMISSION_NOT_FOUND);
    }
  }

  async getListRolesByIds(platformId: number, ids: number[]) {
    return this.rolesRepository.getListRolesByIds(platformId, ids);
  }
}
