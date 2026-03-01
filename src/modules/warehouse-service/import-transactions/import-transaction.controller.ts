import {
  Body, Controller, Get, Param, ParseIntPipe,
  Patch,
  Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { CreateImportTransactionDto } from './dto/create-import-transaction.dto';
import { FilterImportTransactionDto } from './dto/filter-import-transaction.dto';
import { ImportTransactionService } from './import-transaction.service';
import { UpdateImportTransactionDto } from './dto/update-import-transaction.dto';

@Controller('import-transactions')
@ApiTags('Import Transaction')
export class ImportTransactionController {
  constructor(private readonly importTransactionService: ImportTransactionService) { }

  @Get()
  @Permissions([Permission.GET_IMPORT_TRANSACTIONS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterImportTransactionDto,
  ) {
    const platformId = user?.platformId;
    return this.importTransactionService.findAll(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_IMPORT_TRANSACTION])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() body: CreateImportTransactionDto,
  ) {
    return this.importTransactionService.create(user, body);
  }

  @Post('/draft')
  @Permissions([Permission.CREATE_IMPORT_TRANSACTION])
  @AuthClaims()
  createDraft(
  @GetUser() user: GetUserDto,
    @Body() body: CreateImportTransactionDto,
  ) {
    return this.importTransactionService.createDraft(user, body);
  }

  @Get('export')
  @Permissions([Permission.EXPORT_IMPORT_TRANSACTIONS])
  @AuthClaims()
  async exportImportTransactions(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterImportTransactionDto,
  ) {
    const platformId = user?.platformId;
    return this.importTransactionService.export(platformId, filter);
  }

  @Patch(':id/cancel')
  @Permissions([Permission.CANCEL_IMPORT_TRANSACTION])
  @AuthClaims()
  async cancelTransaction(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    return this.importTransactionService.cancel(platformId, id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_IMPORT_TRANSACTION])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateImportTransactionDto,
  ) {
    const platformId = user?.platformId;
    return this.importTransactionService.update(platformId, id, data);
  }

  @Patch(':id/draft')
  @Permissions([Permission.UPDATE_IMPORT_TRANSACTION])
  @AuthClaims()
  async updateDraft(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateImportTransactionDto,
  ) {
    const platformId = user?.platformId;
    return this.importTransactionService.updateDraft(platformId, id, data);
  }

  @Get(':id')
  @Permissions([Permission.GET_IMPORT_TRANSACTION])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const { platformId } = user;
    return this.importTransactionService.findOne(id, platformId);
  }
}
