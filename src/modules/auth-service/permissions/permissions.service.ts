import { Injectable } from '@nestjs/common';

import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Service } from './dto/service.dto';
import { PermissionsRepository } from './permissions.repository';

@Injectable()
export class PermissionsService {
  constructor(private readonly permissionsRepository: PermissionsRepository) { }

  async findAll({
    platformId, page, pageSize, screens, search,
  }: Service.GetPermissionsParams) {
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
        pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const getPermissionsResult = await this.permissionsRepository.findPermissions({
      platformId,
      limit,
      offset,
      screens,
      search,
    });

    return {
      page,
      pageSize: limit,
      totalPage: Math.ceil(getPermissionsResult.total / limit),
      count: getPermissionsResult.total,
      items: getPermissionsResult.permissions,
    };
  }

  async updatePermissions({
    platformId, permissionId, name, description,
  }: Service.UpdatePermissionParams) {
    const permission = await this.permissionsRepository.getPermissionById(platformId, permissionId);
    if (!permission) {
      throw new BaseException(Errors.PERMISSION.PERMISSION_NOT_FOUND);
    }

    if (permission.name !== name) {
      const nameExists = await this.permissionsRepository.checkPermissionExistenceByName(platformId, name);
      if (nameExists) {
        throw new BaseException(Errors.PERMISSION.PERMISSION_NAME_EXISTS);
      }
    }

    return this.permissionsRepository.updatePermission({
      platformId,
      permissionId,
      name,
      description,
    });
  }

  async searchScreens(search?: string): Promise<string[]> {
    return this.permissionsRepository.searchScreens(search);
  }
}
