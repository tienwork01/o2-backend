import { Permission } from '@n-constants';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Body, Controller, Get, Param, ParseIntPipe,
  Post, Put, Query, UseInterceptors,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { GetProductInfoDto } from './dto/get-product-info.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { FilterProductDto, SearchFilterDto } from './dto/filter-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductService } from './products.service';
import { ProductTypeService } from '../product-types/product-types.service';

@Controller('products')
@ApiTags('Products')
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly productTypeService: ProductTypeService,
    private readonly streamingService: StreamingService,

  ) { }

  @Post()
  @Permissions([Permission.CREATE_PRODUCT])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() createProductDto: CreateProductDto,
  ) {
    return this.productService.create(user.platformId, createProductDto);
  }

  @Get()
  @Permissions([Permission.GET_PRODUCTS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterProductDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    return this.productService.findAll(user.platformId, page, pageSize, filter);
  }

  @Get('inventory')
  @Permissions([Permission.GET_PRODUCTS])
  @AuthClaims()
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(300)
  async inventory(
  @Query() filter: SearchFilterDto,
    // @Query() { page, pageSize }: PaginationParamsDto,
    @Query() { page, pageSize },
    @GetUser() user: GetUserDto,
  ) {
    const result = await this.productService.inventory(user.platformId, {
      ...filter,
      page,
      pageSize,
    }, {
      onlyProductHavingQuantityStock: true,
    });

    return result;
  }

  @Get('basic-inventory')
  @Permissions([Permission.GET_PRODUCTS])
  @AuthClaims()
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(300)
  async basicInventory(
  @Query() filter: SearchFilterDto,
    // @Query() { page, pageSize }: PaginationParamsDto,
    @Query() { page, pageSize },
    @GetUser() user: GetUserDto,
  ) {
    const result = await this.productService.inventory(user.platformId, {
      ...filter,
      page,
      pageSize,
    });
    return result;
  }

  @Post('info')
  @Permissions([Permission.GET_PRODUCTS])
  @AuthClaims()
  infoProduct(
  @Body() body: GetProductInfoDto,
    @GetUser() user: GetUserDto,
  ) {
    return this.productService.getProductsBySku(user.platformId, body.data);
  }

  @Get('product-types')
  @Permissions([Permission.GET_PRODUCTS])
  @AuthClaims()
  getListProductType(@GetUser() user: GetUserDto) {
    return this.productTypeService.findAll(user.platformId);
  }

  @Post('import')
  @Permissions([Permission.CREATE_PRODUCT])
  @AuthClaims()
  @ApiBody({ type: [CreateProductDto] })
  import(
  @GetUser() user: GetUserDto,
    @Body() createProductDto: CreateProductDto[],
  ) {
    return this.productService.createMany(user.platformId, createProductDto);
  }

  @Get('template')
  @Permissions([Permission.EXPORT_PRODUCTS])
  @AuthClaims()
  getTemplate(
  @GetUser() user: GetUserDto,
  ) {
    return this.productService.getTemplate(
      user?.platformId,
    );
  }

  @Get('export')
  @Permissions([Permission.EXPORT_PRODUCTS])
  @AuthClaims()
  exportProducts(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterProductDto,
  ) {
    return this.productService.export(
      user?.platformId,
      filter,
    );
  }

  @Get(':id')
  @Permissions([Permission.GET_PRODUCTS])
  @AuthClaims()
  findOne(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.productService.findOne(user.platformId, id);
  }

  @Put(':id')
  @Permissions([Permission.UPDATE_PRODUCT])
  @AuthClaims()
  update(@Param('id', ParseIntPipe) id: number, @GetUser() user: GetUserDto, @Body() data: UpdateProductDto) {
    return this.productService.update(id, user.platformId, data);
  }
}
