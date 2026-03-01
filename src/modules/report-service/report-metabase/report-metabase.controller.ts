import {
  Body, Controller, Get, Param, ParseIntPipe, Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GetUserDto } from '@n-dtos';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';
import { PermissionGuard } from '@n-guards/permission.guard';
import { ReportMetabaseType } from '@prisma/client';
import { ReportMetabaseService } from './report-metabase.service';
import { UpdateMetabasePermissionDto } from './dtos/update-metabase-permission.dto';
import { UpdateMetabaseDto } from './dtos/update-metabase.dto';
import { FilterMetabaseDto } from './dtos/filter-metabase.dto';

@Controller('metabase')
@ApiTags('metabase')
export class ReportMetabaseController {
  constructor(
    private readonly reportMetabaseService: ReportMetabaseService,
    private readonly permissionGuard: PermissionGuard,
  ) { }

  @Get()
  @AuthClaims()
  async getList(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterMetabaseDto,
  ) {
    const hasViewAllPermission = await this.permissionGuard.checkPermissions(user.id, [Permission.VIEW_ALL_REPORT_METABASE]);

    return this.reportMetabaseService.getList(user, hasViewAllPermission, filter);
  }

  @Put(':metabaseId')
  @Permissions([Permission.UPDATE_REPORT_METABASE])
  @AuthClaims()
  async update(
  @Param('metabaseId', ParseIntPipe) metabaseId: number,
    @Body() data: UpdateMetabaseDto,
  ) {
    return this.reportMetabaseService.renameReport(metabaseId, data);
  }

  @Put(':metabaseId/permission')
  @Permissions([Permission.UPDATE_REPORT_METABASE])
  @AuthClaims()
  async updatePermission(
  @Param('metabaseId', ParseIntPipe) metabaseId: number,
    @Body() data: UpdateMetabasePermissionDto,
    @GetUser() user: GetUserDto,
  ) {
    return this.reportMetabaseService.updatePermission(user.platformId, metabaseId, data);
  }

  @Get(':metabaseId/role/card')
  @AuthClaims()
  async getRolesCard(
  @Param('metabaseId', ParseIntPipe) metabaseId: number,
    @GetUser() user: GetUserDto,
  ) {
    const hasViewAllPermission = await this.permissionGuard.checkPermissions(user.id, [Permission.VIEW_ALL_REPORT_METABASE]);

    return this.reportMetabaseService.getRoles(user, metabaseId, ReportMetabaseType.CARD, hasViewAllPermission);
  }

  @Get(':metabaseId/role/dashboard')
  @AuthClaims()
  async getRolesDashboard(
  @Param('metabaseId', ParseIntPipe) metabaseId: number,
    @GetUser() user: GetUserDto,
  ) {
    const hasViewAllPermission = await this.permissionGuard.checkPermissions(user.id, [Permission.VIEW_ALL_REPORT_METABASE]);

    return this.reportMetabaseService.getRoles(user, metabaseId, ReportMetabaseType.DASHBOARD, hasViewAllPermission);
  }

  @Get(':metabaseId/card')
  @AuthClaims()
  async getEmbedCard(
  @Param('metabaseId', ParseIntPipe) metabaseId: number,
    @GetUser() user: GetUserDto,
  ) {
    const hasViewAllPermission = await this.permissionGuard.checkPermissions(user.id, [Permission.VIEW_ALL_REPORT_METABASE]);

    return this.reportMetabaseService.getOne(user, metabaseId, ReportMetabaseType.CARD, hasViewAllPermission);
  }

  @Get(':metabaseId/dashboard')
  @AuthClaims()
  async getEmbedDashboard(
  @Param('metabaseId', ParseIntPipe) metabaseId: number,
    @GetUser() user: GetUserDto,
  ) {
    const hasViewAllPermission = await this.permissionGuard.checkPermissions(user.id, [Permission.VIEW_ALL_REPORT_METABASE]);

    return this.reportMetabaseService.getOne(user, metabaseId, ReportMetabaseType.DASHBOARD, hasViewAllPermission);
  }
}
