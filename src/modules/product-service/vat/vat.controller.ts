import {
  Body,
  Controller, Get, Param, Patch, Post, Query,
} from '@nestjs/common';
import { Permission } from '@n-constants';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';

import { VatService } from './vat.service';
import { CreateVatDto, FilterVatDto, UpdateVatDto } from './dtos';

@Controller('vat')
@ApiTags('Vat')
export class VatController {
  constructor(private readonly vatService: VatService) {}

  @Post()
  @Permissions([Permission.CREATE_VAT])
  @AuthClaims()
  create(@GetUser() user: GetUserDto, @Body() createVatDto: CreateVatDto) {
    return this.vatService.createVat(createVatDto, user.platformId);
  }

  @Get('pagination')
  @Permissions([Permission.GET_VAT])
  @AuthClaims()
  findAllByPagination(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterVatDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    return this.vatService.getListPaginatedVat(
      user?.platformId,
      filter.isActive,
      page,
      pageSize,
      filter.search,
    );
  }

  @Get('')
  @Permissions([Permission.GET_VAT])
  @AuthClaims()
  findAll(@GetUser() user: GetUserDto, @Query() filter: FilterVatDto) {
    return this.vatService.getListVat(
      user?.platformId,
      filter.isActive,
    );
  }

  @Get(':id')
  @Permissions([Permission.GET_VAT])
  @AuthClaims()
  findOne(@GetUser() user: GetUserDto, @Param('id') id: string) {
    return this.vatService.getVatById(user?.platformId, +id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_VAT])
  @AuthClaims()
  update(@GetUser() user: GetUserDto, @Param('id') id: string, @Body() updateVatDto: UpdateVatDto) {
    return this.vatService.updateVat(
      user?.platformId,
      +id,
      updateVatDto,
    );
  }
}
