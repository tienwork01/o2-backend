import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';

import { ProductServiceVisitTypesService } from './product-service-visit-types.service';
import { UpdateProductServiceVisitTypeDto } from './dto/update-product-service-visit-types.dto';

@Controller('product-service-visit-types')
@ApiTags('Product Service Visit Type')
export class ProductServiceVisitTypesController {
  constructor(
    private readonly productServiceVisitTypesService: ProductServiceVisitTypesService,
  ) { }

  @Patch()
  @Permissions([Permission.UPDATE_CATEGORY])
  @AuthClaims()
  @ApiBody({ type: [UpdateProductServiceVisitTypeDto] })
  updateProductServiceVisitTypes(
  @GetUser() user: GetUserDto,
    @Body() data: UpdateProductServiceVisitTypeDto[],
  ) {
    return this.productServiceVisitTypesService.updateProductServiceVisitTypes(
      user.platformId,
      data,
    );
  }

  @Get(':productServiceId')
  @Permissions([Permission.GET_CATEGORY])
  @AuthClaims()
  getProductServiceVisitTypes(
  @GetUser() user: GetUserDto,
    @Param('productServiceId', ParseIntPipe) productServiceId: number,
    @Query('branchId', ParseIntPipe) branchId: number,
  ) {
    return this.productServiceVisitTypesService.getProductServiceVisitTypes(
      user.platformId,
      productServiceId,
      branchId,
    );
  }
}
