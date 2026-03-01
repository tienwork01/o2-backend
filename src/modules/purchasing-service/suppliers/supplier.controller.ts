import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Post,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GetUser, AuthClaims, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { SupplierService } from './supplier.service';
import { FilterSupplierDto } from './dtos/filter-supplier.dto';
import { UpdateSupplierStatusDto } from './dtos/update-supplier-status.dto';
import { CreateSupplierDto } from './dtos/create-supplier.dto';
import { UpdateSupplierDto } from './dtos/update-supplier.dto';

@Controller('suppliers')
@ApiTags('Suppliers')
export class SupplierController {
  constructor(
    private readonly supplierService: SupplierService,
  ) { }

  @Post()
  @Permissions([Permission.CREATE_SUPPLIER])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createDto: CreateSupplierDto,
  ) {
    return this.supplierService.create(user.platformId, createDto);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_SUPPLIER])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateSupplierDto,
  ) {
    return this.supplierService.update(id, user.platformId, updateDto);
  }

  @Get()
  @Permissions([Permission.GET_SUPPLIERS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterSupplierDto,
  ) {
    const platformId = user?.platformId;
    return this.supplierService.getSuppliers(platformId, filter);
  }

  @Get('export')
  @Permissions([Permission.GET_SUPPLIERS])
  @AuthClaims()
  async export(@GetUser() user: GetUserDto, @Query() filter?: FilterSupplierDto) {
    const platformId = user?.platformId;
    return this.supplierService.export(platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_SUPPLIER])
  @AuthClaims()
  async getSupplierById(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number) {
    return this.supplierService.getSupplierById(user?.platformId, id);
  }

  @Patch('status/:id')
  @Permissions([Permission.UPDATE_SUPPLIER])
  @AuthClaims()
  updateSupplierStatus(
  @GetUser() user: GetUserDto,
    @Param('id') id: number,
    @Body() data: UpdateSupplierStatusDto,
  ) {
    return this.supplierService.updateSupplier(user?.platformId, id, data);
  }
}
