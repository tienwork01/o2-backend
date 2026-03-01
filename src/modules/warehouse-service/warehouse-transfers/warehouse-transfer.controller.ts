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
import { WarehouseTransferService } from './warehouse-transfer.service';
import { FilterWarehouseTransferDto } from './dto/filter-warehouse-transfers.dto';
import { CreateWarehouseTransferDto } from './dto/create-warehouse-transfer.dto';
import { UpdateWarehouseTransferDto } from './dto/update-warehouse-transfer.dto';
import { ImportWarehouseTransferDto } from './dto/import-warehouse-transfer.dto';

@Controller('warehouse-transfer')
@ApiTags('Warehouse Transfer')
export class WarehouseTransferController {
  constructor(private readonly warehouseTransferService: WarehouseTransferService) { }

  @Get()
  @Permissions([Permission.GET_WAREHOUSE_TRANSFERS])
  @AuthClaims()
  async findWarehouseTransfers(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterWarehouseTransferDto,
  ) {
    const platformId = user?.platformId;
    return this.warehouseTransferService.findWarehouseTransfers(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_WAREHOUSE_TRANSFER])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() createWarehouseTransferDto: CreateWarehouseTransferDto,
  ) {
    return this.warehouseTransferService.create(user, createWarehouseTransferDto);
  }

  @Post('import')
  @Permissions([Permission.CREATE_WAREHOUSE_TRANSFER])
  @AuthClaims()
  createMany(
  @GetUser() user: GetUserDto,
    @Body() data: ImportWarehouseTransferDto[],
  ) {
    return this.warehouseTransferService.createMany(user, data);
  }

  @Post('/draft')
  @Permissions([Permission.CREATE_WAREHOUSE_TRANSFER])
  @AuthClaims()
  createDraft(
  @GetUser() user: GetUserDto,
    @Body() body: CreateWarehouseTransferDto,
  ) {
    return this.warehouseTransferService.createDraft(user, body);
  }

  @Get('export')
  @Permissions([Permission.EXPORT_WAREHOUSE_TRANSFERS])
  @AuthClaims()
  async export(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterWarehouseTransferDto,
  ) {
    const platformId = user?.platformId;
    return this.warehouseTransferService.exportWarehouseTransfer(platformId, filter);
  }

  @Get('template')
  @Permissions([Permission.CREATE_WAREHOUSE_TRANSFER])
  @AuthClaims()
  async getTemplate(
  @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.warehouseTransferService.getTemplate(platformId);
  }

  @Get(':id')
  @Permissions([Permission.GET_WAREHOUSE_TRANSFER])
  @AuthClaims()
  async findWarehouseTransferById(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    return this.warehouseTransferService.findWarehouseTransferById(platformId, id);
  }

  @Patch(':id/cancel')
  @Permissions([Permission.CANCEL_WAREHOUSE_TRANSFER])
  @AuthClaims()
  cancel(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    return this.warehouseTransferService.cancel(platformId, id);
  }

  @Patch(':id/draft')
  @Permissions([Permission.UPDATE_WAREHOUSE_TRANSFER])
  @AuthClaims()
  async updateDraft(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateWarehouseTransferDto,
  ) {
    return this.warehouseTransferService.updateDraft(user, id, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_WAREHOUSE_TRANSFER])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateWarehouseTransferDto,
  ) {
    return this.warehouseTransferService.update(user, id, data);
  }
}
