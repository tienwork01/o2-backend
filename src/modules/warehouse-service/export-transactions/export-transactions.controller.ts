import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body,
  Controller, Get, Param, ParseIntPipe,
  Patch,
  Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { CreateExportTransactionDto } from './dtos/create-export-transaction.dto';
import { UpdateExportTransactionDto } from './dtos/update-export-transaction.dto';
import { FilterExportTransactionsDto } from './dtos/filter-export-transactions.dto';
import { ExportTransactionsService } from './export-transactions.service';

@Controller('export-transactions')
@ApiTags('Export Transaction')
export class ExportTransactionsController {
  constructor(private readonly exportTransactionsService: ExportTransactionsService) { }

  @Get()
  @Permissions([Permission.GET_EXPORT_TRANSACTIONS])
  @AuthClaims()
  async findExportTransactions(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterExportTransactionsDto,
  ) {
    const platformId = user?.platformId;
    return this.exportTransactionsService.findExportTransactions(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_EXPORT_TRANSACTION])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() body: CreateExportTransactionDto,
  ) {
    return this.exportTransactionsService.createExportTransaction(user, body);
  }

  @Post('/draft')
  @Permissions([Permission.CREATE_EXPORT_TRANSACTION])
  @AuthClaims()
  createDraft(
  @GetUser() user: GetUserDto,
    @Body() body: CreateExportTransactionDto,
  ) {
    return this.exportTransactionsService.createDraftExportTransaction(user, body);
  }

  @Get('export')
  @Permissions([Permission.EXPORT_EXPORT_TRANSACTIONS])
  @AuthClaims()
  async exportExportTransactions(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterExportTransactionsDto,
  ) {
    const platformId = user?.platformId;
    return this.exportTransactionsService.exportExportTransactions(platformId, filter);
  }

  @Patch(':id/cancel')
  @Permissions([Permission.CANCEL_EXPORT_TRANSACTION])
  @AuthClaims()
  async cancelExportTransaction(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    return this.exportTransactionsService.cancelExportTransaction(platformId, id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_EXPORT_TRANSACTION])
  @AuthClaims()
  async updateExportTransaction(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateExportTransactionDto,
  ) {
    return this.exportTransactionsService.updateExportTransaction(user, id, data);
  }

  @Patch(':id/draft')
  @Permissions([Permission.UPDATE_EXPORT_TRANSACTION])
  @AuthClaims()
  async updateDraftExportTransaction(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateExportTransactionDto,
  ) {
    const platformId = user?.platformId;
    return this.exportTransactionsService.updateDraftExportTransaction(platformId, id, data);
  }

  @Get(':id')
  @Permissions([Permission.GET_EXPORT_TRANSACTION])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    return this.exportTransactionsService.findOne(id, platformId);
  }
}
