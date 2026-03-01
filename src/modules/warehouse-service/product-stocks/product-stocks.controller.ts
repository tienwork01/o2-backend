import {
  Body,
  Controller, Get, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { FilterProductStockDto } from './dto/filter-product-stock.dto';
import { ProductStockService } from './product-stocks.service';
import { FilterProductStockOptionDto } from './dto/filter-product-stock-option.dto';
import { GetProductInfoDto } from './dto/get-product-info.dto';
import { FilterProductStockSummaryDto } from './dto/filter-product-stock-summary.dto';

@Controller('product-stocks')
@ApiTags('Product Stock')
export class ProductStockController {
  constructor(private readonly productStocksService: ProductStockService) { }

  @Get('export')
  @Permissions([Permission.EXPORT_PRODUCT_STOCKS])
  @AuthClaims()
  async export(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterProductStockDto,
  ) {
    const platformId = user?.platformId;
    delete filter.page;
    delete filter.pageSize;
    return this.productStocksService.export(platformId, filter);
  }

  @Get('/option')
  @Permissions([Permission.GET_PRODUCT_STOCKS])
  @AuthClaims()
  findOption(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterProductStockOptionDto,
  ) {
    return this.productStocksService.findOption(user.platformId, filter);
  }

  @Post('info')
  @Permissions([Permission.GET_PRODUCT_STOCKS])
  @AuthClaims()
  infoProduct(
  @Body() body: GetProductInfoDto,
    @GetUser() user: GetUserDto,
  ) {
    return this.productStocksService.getProductsBySku(user.platformId, body);
  }

  @Get()
  @Permissions([Permission.GET_PRODUCT_STOCKS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterProductStockDto,
  ) {
    return this.productStocksService.findAll(user.platformId, filter);
  }

  @Get('summary')
  @Permissions([Permission.GET_PRODUCT_STOCKS])
  @AuthClaims()
  findSummary(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterProductStockSummaryDto,
  ) {
    return this.productStocksService.findSummary(user.platformId, filter);
  }
}
