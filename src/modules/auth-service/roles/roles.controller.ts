import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  AddPermissionsToRoleDto,
  AddUsersToRoleDto,
  CreateRoleDto,
  FilterRoleDto,
  RemovePermissionsFromRoleDto,
  RemoveUsersFromRoleDto,
  SearchRoleDto,
  UpdateRoleDto,
} from './dto';
import { RolesService } from './roles.service';

@Controller('roles')
@ApiTags('Role')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @Permissions([Permission.CREATE_ROLE])
  @AuthClaims()
  create(
  @Body() createRoleDto: CreateRoleDto,
    @GetUser() user: GetUserDto,
  ) {
    return this.rolesService.createRole(createRoleDto, user?.platformId);
  }

  @Get()
  @Permissions([Permission.GET_ROLES])
  @AuthClaims()
  findAll(
  @Query() { page, pageSize }: PaginationParamsDto,
    @Query() search: SearchRoleDto,
    @Query() filter: FilterRoleDto,
  ) {
    return this.rolesService.getRoles(page, pageSize, search, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_ROLE])
  @AuthClaims()
  findOne(@Param('id') id: string) {
    return this.rolesService.getRoleById(+id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_ROLE])
  @AuthClaims()
  update(
  @Param('id') id: string,
    @GetUser() user: GetUserDto,
    @Body() updateRoleDto: UpdateRoleDto,
  ) {
    return this.rolesService.updateRole(+id, user?.platformId, updateRoleDto);
  }

  @Delete(':id')
  @Permissions([Permission.DELETE_ROLE])
  @AuthClaims()
  remove(@Param('id') id: string) {
    return this.rolesService.deleteRole(+id);
  }

  @Get(':id/permissions')
  @Permissions([Permission.GET_ROLE])
  @AuthClaims()
  async getPermissionsInRole(
  @Param('id') id: string,
    @GetUser() user: GetUserDto,
  ) {
    const permissions = await this.rolesService.getPermissionsByRoleId(user?.platformId, +id);

    return {
      total: permissions.length,
      items: permissions,
    };
  }

  @Post(':id/permissions')
  @Permissions([Permission.UPDATE_ROLE])
  @AuthClaims()
  addPermissionsToRole(
  @Param('id') id: string,
    @GetUser() user: GetUserDto,
    @Body() data: AddPermissionsToRoleDto,
  ) {
    return this.rolesService.addPermissionsToRole(user?.platformId, +id, data.permissionIds);
  }

  @Delete(':id/permissions')
  @Permissions([Permission.UPDATE_ROLE])
  @AuthClaims()
  removePermissionsFromRole(
  @Param('id') id: string,
    @GetUser() user: GetUserDto,
    @Body() updateRoleDto: RemovePermissionsFromRoleDto,
  ) {
    return this.rolesService.removePermissionsFromRole(user?.platformId, +id, updateRoleDto.permissionIds);
  }

  @Post(':id/users')
  @Permissions([Permission.UPDATE_ROLE])
  @AuthClaims()
  addUsersToRole(
  @Param('id') id: string,
    @GetUser() user: GetUserDto,
    @Body() data: AddUsersToRoleDto,
  ) {
    return this.rolesService.addUsersToRole(user?.platformId, +id, data.userIds);
  }

  @Delete(':id/users')
  @Permissions([Permission.UPDATE_ROLE])
  @AuthClaims()
  removeUsersFromRole(
  @Param('id') id: string,
    @GetUser() user: GetUserDto,
    @Body() data: RemoveUsersFromRoleDto,
  ) {
    return this.rolesService.removeUsersFromRole(user?.platformId, +id, data.userIds);
  }
}
