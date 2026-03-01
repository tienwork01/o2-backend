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
  Post,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Controller as Api } from './dto/controller.dto';
import { ProductCategoriesService } from './product-categories.service';

@Controller('products')
@ApiTags('Products')
export class ProductCategoryController {
  constructor(
    private readonly productCategoryService: ProductCategoriesService,
  ) {}

  @Get('categories')
  @Permissions([Permission.GET_PRODUCT_CATEGORIES])
  @AuthClaims()
  @ApiOkResponse({ type: [Api.ProductCategory] })
  async getProductCategories(
    @GetUser() user: GetUserDto,
      @Query() request: Api.GetProductCategoriesParams,
  ): Promise<Api.ProductCategory[]> {
    const categories = await this.productCategoryService.getCategories({
      platformId: user?.platformId,
      parentId: request.parentId ?? null,
      isActive: request.isActive,
    });

    return categories.map((cat) => ({
      id: cat.id,
      parentId: cat.parentId,
      name: cat.name,
      isLeaf: (cat.right - cat.left) === 1,
      isActive: cat.isActive,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
    }));
  }

  @Post('categories')
  @Permissions([Permission.CREATE_PRODUCT_CATEGORY])
  @AuthClaims()
  @ApiOkResponse({ type: Api.ProductCategory })
  async createCategory(
    @GetUser() user: GetUserDto,
      @Body() request: Api.CreateProductCategoryBody,
  ): Promise<Api.ProductCategory> {
    const category = await this.productCategoryService.createCategory({
      platformId: user?.platformId,
      name: request.name,
      parentId: request.parentId,
      isActive: request.isActive,
    });

    return {
      id: category.id,
      parentId: category.parentId,
      name: category.name,
      isActive: category.isActive,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }

  @Patch('categories/:id')
  @Permissions([Permission.UPDATE_PRODUCT_CATEGORY])
  @AuthClaims()
  @ApiOkResponse({ type: Api.ProductCategory })
  async updateCategory(
    @Param('id', ParseIntPipe) id: number,
      @Body() request: Api.UpdateProductCategoryBody,
      @GetUser() user: GetUserDto,
  ): Promise<Api.ProductCategory> {
    const category = await this.productCategoryService.updateCategory({
      id,
      platformId: user?.platformId,
      name: request.name,
      parentId: request.parentId,
      isActive: request.isActive,
    });

    return {
      id: category.id,
      parentId: category.parentId,
      name: category.name,
      isActive: category.isActive,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}
