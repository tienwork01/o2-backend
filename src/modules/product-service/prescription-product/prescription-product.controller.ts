import {
  Controller, Get, Patch, ParseIntPipe, Param, Query, Body,
} from '@nestjs/common';

import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { PrescriptionProductService } from './prescription-product.service';
import { FilterPrescriptionProductDto } from './dtos/filter-prescription-product.dto';
import { UpdatePrescriptionProductDto } from './dtos/update-prescription-product.dto';

@ApiTags('Prescription Product')
@Controller('prescription-product')
export class PrescriptionProductController {
  constructor(private readonly prescriptionProductService: PrescriptionProductService) { }

  @Get('histories/:id')
  @Permissions([Permission.GET_PRESCRIPTION_PRODUCTS])
  @AuthClaims()
  getHistories(
  @Param('id', ParseIntPipe) id: number,
  ) {
    return this.prescriptionProductService.findAllPrescriptionProductHistories(id);
  }

  @Get()
  @Permissions([Permission.GET_PRESCRIPTION_PRODUCTS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterPrescriptionProductDto,
  ) {
    return this.prescriptionProductService.findAllPrescriptionProduct(user.platformId, filter);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_PRESCRIPTION_PRODUCT])
  @AuthClaims()
  update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDiseasesDto: UpdatePrescriptionProductDto,
  ) {
    return this.prescriptionProductService.updatePrescriptionProduct(user.platformId, id, {
      creatorId: user.id,
      creatorName: user.name,
      creatorPhone: user.phone,
      creatorTitleIds: user.titleIds,
    }, updateDiseasesDto);
  }
}
