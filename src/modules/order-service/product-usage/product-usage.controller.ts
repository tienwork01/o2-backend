import {
  Controller, Get, Param, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { ProductUsageService } from './product-usage.service';
import { FilterProductUsageDto } from './dto/filter-product-usage.dto';

@Controller('product-usage')
@ApiTags('Product Usage')
export class ProductUsageController {
  constructor(
    private readonly productUsageService: ProductUsageService,
  ) {}

  @Get('using/:customerId')
  @AuthClaims()
  using(
  @GetUser() user: GetUserDto,
    @Param('customerId') customerId: number,
    @Query() filter: FilterProductUsageDto,
  ) {
    return this.productUsageService.findAll(user.platformId, customerId, filter, 'using');
  }

  @Get('used/:customerId')
  @AuthClaims()
  used(
  @GetUser() user: GetUserDto,
    @Param('customerId') customerId: number,
    @Query() filter: FilterProductUsageDto,
  ) {
    return this.productUsageService.findAll(user.platformId, customerId, filter, 'used');
  }
}
