import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Controller,
  Get,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterProductConsumablesDto } from './dto/filter-product-consumables.dto';
import { ProductConsumablesService } from './product-consumables.service';

@Controller('product-consumables')
@ApiTags('Products Consumables')
export class ProductConsumablesController {
  constructor(private readonly productConsumablesService: ProductConsumablesService) { }

  @Get()
  @Permissions([Permission.GET_PRODUCT_CONSUMABLES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterProductConsumablesDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    return this.productConsumablesService.findAll(
      user.platformId,
      {
        ...filter,
        page,
        pageSize,
      },
    );
  }

  @Get('export')
  @Permissions([Permission.EXPORT_PRODUCT_CONSUMABLES])
  @AuthClaims()
  export(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterProductConsumablesDto,
  ) {
    return this.productConsumablesService.export(
      user.platformId,
      filter,
    );
  }
}
