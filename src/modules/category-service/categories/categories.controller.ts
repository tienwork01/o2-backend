import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Body,
  Controller, Get,
  Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { CategoriesService } from './categories.service';
import {
  CreateCateDto,
  FilterCateDto,
  SearchCateDto, UpdateCateDto,
  UpdateDefaultCateDto,
} from './dto';
import { CategoryEntity } from './entities/category.entity';

@Controller('categories')
@ApiTags('Category')
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
  ) { }

  @Post()
  @Permissions([Permission.CREATE_CATEGORY])
  @AuthClaims()
  @ApiCreatedResponse({ type: CategoryEntity })
  async create(
  @GetUser() user: GetUserDto,
    @Body() createCategoryDto: CreateCateDto,
  ) {
    const platformId = user?.platformId;
    const createdCategory = await this.categoriesService.createCategory(createCategoryDto, platformId);

    return createdCategory;
  }

  @Get('pagination')
  @Permissions([Permission.GET_CATEGORIES])
  @AuthClaims()
  @ApiOkResponse({ type: CategoryEntity, isArray: true })
  findAll(
  @GetUser() user: GetUserDto,
    @Query() { page, pageSize }: PaginationParamsDto,
    @Query() search?: SearchCateDto,
    @Query() filter?: FilterCateDto,
  ) {
    const platformId = user?.platformId;
    return this.categoriesService.getListCategory(
      platformId,
      filter,
      page,
      pageSize,
      search,
    );
  }

  @Get(':id')
  @Permissions([Permission.GET_CATEGORY])
  @AuthClaims()
  @ApiOkResponse({ type: CategoryEntity })
  findOne(@GetUser() user: GetUserDto, @Param('id') id: string) {
    const platformId = user?.platformId;
    return this.categoriesService.getCategoryById(platformId, +id);
  }

  @Patch('default')
  @Permissions([Permission.UPDATE_CATEGORY])
  @AuthClaims()
  @ApiOkResponse({ type: CategoryEntity })
  async updateDefault(
  @GetUser() user: GetUserDto,
    @Body() updateDefaultDto: UpdateDefaultCateDto,
  ) {
    const platformId = user?.platformId;
    const updatedCategory = await this.categoriesService.updateDefault(
      platformId,
      updateDefaultDto,
    );

    return updatedCategory;
  }

  @Patch('student/:id')
  @Permissions([Permission.UPDATE_CATEGORY])
  @AuthClaims()
  @ApiOkResponse({ type: CategoryEntity })
  async updateStudent(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    const updatedCategory = await this.categoriesService.updateStudent(
      platformId,
      id,
    );

    return updatedCategory;
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_CATEGORY])
  @AuthClaims()
  @ApiOkResponse({ type: CategoryEntity })
  async update(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number, @Body() updateCategoryDto: UpdateCateDto) {
    const platformId = user?.platformId;
    const updatedCategory = await this.categoriesService.updateCategory(
      platformId,
      id,
      updateCategoryDto,
    );

    return updatedCategory;
  }

  @Get()
  @Permissions([Permission.GET_CATEGORIES])
  @AuthClaims()
  getCategories(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterCateDto,
  ) {
    const platformId = user?.platformId;
    return this.categoriesService.getCategories(platformId, filter);
  }
}
