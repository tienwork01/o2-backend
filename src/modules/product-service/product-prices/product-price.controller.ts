import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { CreateProductPriceDto, ImportProductPriceDto } from './dto/create-product-price.dto';
import { FilterPriceDto } from './dto/filter-product-price.dto';
import { ToggleProductPriceDto } from './dto/toggle-product-price.dto';
import { ProductPriceService } from './product-price.service';

@Controller('product-prices')
@ApiTags('Products Price')
export class ProductPriceController {
  constructor(private readonly productPricesService: ProductPriceService) { }

  @Post()
  @Permissions([Permission.CREATE_PRODUCT_PRICE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createProductPriceDto: CreateProductPriceDto,
  ) {
    const newPrice = await this.productPricesService.create(
      user.platformId,
      { creatorId: user.id, creatorName: user.name },
      createProductPriceDto,
    );

    return newPrice;
  }

  @Get()
  @Permissions([Permission.GET_PRODUCT_PRICES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterPriceDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    return this.productPricesService.findAll(
      user.platformId,
      {
        ...filter,
        page,
        pageSize,
      },
    );
  }

  @Post('import')
  @Permissions([Permission.CREATE_PRODUCT_PRICE])
  @AuthClaims()
  @ApiBody({ type: [ImportProductPriceDto], isArray: true })
  import(
  @GetUser() user: GetUserDto,
    @Body() createProductPriceDto: ImportProductPriceDto[],
  ) {
    return this.productPricesService.createMany(user.platformId, { creatorId: user.id, creatorName: user.name }, createProductPriceDto);
  }

  @Get('template')
  @Permissions([Permission.EXPORT_PRODUCT_PRICES])
  @AuthClaims()
  getTemplate(
  @GetUser() user: GetUserDto,
  ) {
    return this.productPricesService.getForTemplate(
      user?.platformId,
    );
  }

  @Get('export')
  @Permissions([Permission.EXPORT_PRODUCT_PRICES])
  @AuthClaims()
  export(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterPriceDto,
  ) {
    return this.productPricesService.export(
      user.platformId,
      filter,
    );
  }

  @Get(':id')
  @Permissions([Permission.GET_PRODUCT_PRICE])
  @AuthClaims()
  findOne(@GetUser() user: GetUserDto, @Param('id') id: string) {
    return this.productPricesService.findOne(user.platformId, +id);
  }

  @Patch('toggleActive')
  @Permissions([Permission.UPDATE_PRODUCT_PRICE])
  @AuthClaims()
  toggleActive(
  @GetUser() user: GetUserDto,
    @Body() toggleProductPriceDto: ToggleProductPriceDto,
  ) {
    return this.productPricesService.toggleActive(
      user.platformId,
      toggleProductPriceDto.ids,
      toggleProductPriceDto.isActive,
      toggleProductPriceDto.mode,
    );
  }
}
