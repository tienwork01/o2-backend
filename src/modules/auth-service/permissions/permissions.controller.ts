import {
  Body, Controller, Get, Param, Patch, Query,
} from '@nestjs/common';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { ApiTags } from '@nestjs/swagger';
import { Controller as Api } from './dto/controller.dto';
import { FilterPermissionDto } from './dto/get-permissions.dto';
import { SearchScreensDto } from './dto/search-screens.dto';
import { PermissionsService } from './permissions.service';

@Controller('permissions')
@ApiTags('Permission')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {
  }

  @Get()
  @Permissions([Permission.GET_PERMISSIONS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() query: FilterPermissionDto,
  ) {
    return this.permissionsService.findAll({
      platformId: user.platformId,
      page: query.page,
      pageSize: query.pageSize,
      screens: query.screens,
      search: query.search,
    });
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_PERMISSION])
  @AuthClaims()
  async updatePermissions(
  @GetUser() user: GetUserDto,
    @Param('id') id: string,
    @Body() data: Api.UpdatePermissionData,
  ) {
    return this.permissionsService.updatePermissions({
      permissionId: +id,
      platformId: user.platformId,
      name: data.name,
      description: data.description,
    });
  }

  @Get('screens')
  @Permissions([Permission.GET_SCREENS])
  @AuthClaims()
  async getScreens(
  @Query() query: SearchScreensDto,
  ) {
    const screens = await this.permissionsService.searchScreens(query.search);
    return {
      items: screens,
    };
  }
}
