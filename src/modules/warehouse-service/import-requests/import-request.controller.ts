import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { CreateImportRequestDto } from './dto/create-import-request.dto';
import { ImportRequestService } from './import-request.service';
import { FilterImportRequestDto } from './dto/filter-import-requests.dto';

@Controller('import-requests')
@ApiTags('Import Request')
export class ImportRequestController {
  constructor(private readonly importRequestService: ImportRequestService) { }

  @Get()
  @Permissions([Permission.GET_IMPORT_REQUESTS])
  @AuthClaims()
  async findImportRequests(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterImportRequestDto,
  ) {
    const platformId = user?.platformId;
    return this.importRequestService.findImportRequests(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_IMPORT_REQUEST])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() createImportRequestDto: CreateImportRequestDto,
  ) {
    return this.importRequestService.create(user, createImportRequestDto);
  }

  @Get('export')
  @Permissions([Permission.EXPORT_IMPORT_REQUESTS])
  @AuthClaims()
  async export(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterImportRequestDto,
  ) {
    const platformId = user?.platformId;
    return this.importRequestService.export(platformId, filter);
  }

  @Patch(':importRequestId/cancel')
  @Permissions([Permission.UPDATE_IMPORT_REQUEST])
  @AuthClaims()
  cancel(
  @GetUser() user: GetUserDto,
    @Param('importRequestId', ParseIntPipe) importRequestId: number,
  ) {
    const platformId = user?.platformId;
    return this.importRequestService.cancel(platformId, importRequestId);
  }

  @Patch('/:importRequestId/close')
  @Permissions([Permission.UPDATE_IMPORT_REQUEST])
  @AuthClaims()
  close(
  @GetUser() user: GetUserDto,
    @Param('importRequestId', ParseIntPipe) importRequestId: number,
  ) {
    const platformId = user?.platformId;
    return this.importRequestService.close(platformId, importRequestId);
  }

  @Post('/:importRequestId/clone')
  @Permissions([Permission.CREATE_IMPORT_REQUEST])
  @AuthClaims()
  clone(
  @Param('importRequestId', ParseIntPipe) importRequestId: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.importRequestService.clone(importRequestId, user);
  }

  @Get('/by-reference-code/:referenceCode')
  @Permissions([Permission.GET_IMPORT_REQUEST])
  @AuthClaims()
  async getImportRequestByReferenceCode(
  @GetUser() user: GetUserDto,
    @Param('referenceCode') referenceCode: string,
  ) {
    const platformId = user?.platformId;
    return this.importRequestService.getByReferenceCode(platformId, referenceCode);
  }

  @Get(':id')
  @Permissions([Permission.GET_IMPORT_REQUEST])
  @AuthClaims()
  async getImportRequest(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    return this.importRequestService.getById(platformId, id);
  }
}
