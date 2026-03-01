import {
  Body,
  Controller, Get, Post, Query, Patch,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';

import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { ExportRequestsService } from './export-requests.service';
import { FilterExportRequestDto } from './dtos/filter-export-requests.dto';
import { CreateExportRequestDto } from './dtos/create-export-request.dto';

@Controller('export-requests')
@ApiTags('Export Request')
export class ExportRequestsController {
  constructor(private readonly exportRequestsService: ExportRequestsService) { }

  @Get()
  @Permissions([Permission.GET_EXPORT_REQUESTS])
  @AuthClaims()
  async findExportRequests(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterExportRequestDto,
  ) {
    const platformId = user?.platformId;
    return this.exportRequestsService.findExportRequests(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_EXPORT_REQUEST])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() exportRequest: CreateExportRequestDto,
  ) {
    return this.exportRequestsService.create(user, exportRequest);
  }

  @Get('export')
  @Permissions([Permission.EXPORT_EXPORT_REQUESTS])
  @AuthClaims()
  async export(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterExportRequestDto,
  ) {
    const platformId = user?.platformId;
    return this.exportRequestsService.export(platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_EXPORT_REQUEST])
  @AuthClaims()
  async getExportRequest(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    return this.exportRequestsService.getExportRequestById(platformId, id);
  }

  @Patch('cancel/:exportRequestId')
  @Permissions([Permission.UPDATE_EXPORT_REQUEST])
  @AuthClaims()
  cancel(
  @GetUser() user: GetUserDto,
    @Param('exportRequestId', ParseIntPipe) exportRequestId: number,
  ) {
    const platformId = user?.platformId;
    return this.exportRequestsService.cancel(platformId, exportRequestId);
  }

  @Patch('close/:exportRequestId')
  @Permissions([Permission.UPDATE_EXPORT_REQUEST])
  @AuthClaims()
  close(
  @GetUser() user: GetUserDto,
    @Param('exportRequestId', ParseIntPipe) exportRequestId: number,
  ) {
    const platformId = user?.platformId;
    return this.exportRequestsService.close(platformId, exportRequestId);
  }

  @Post('duplication/:exportRequestId')
  @Permissions([Permission.CREATE_EXPORT_REQUEST])
  @AuthClaims()
  duplicate(
  @GetUser() user: GetUserDto,
    @Param('exportRequestId', ParseIntPipe) exportRequestId: number,
  ) {
    return this.exportRequestsService.duplicate(exportRequestId, user);
  }
}
