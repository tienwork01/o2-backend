import {
  Controller, Get, Post, Body, Patch, Query, Param, ParseIntPipe,
} from '@nestjs/common';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { CreateProductServiceSettingDto } from './dto/create-product-service-setting.dto';
import { FilterProductServiceSettingDto } from './dto/filter-product-service-setting.dto';
import { UpdateProductServiceSettingDto } from './dto/update-product-service-setting.dto';
import { ProductServiceSettingsService } from './product-service-settings.service';

@Controller('appointment-product-service-settings')
@ApiTags('Schedule Product Service Settings')
export class ProductServiceSettingsController {
  constructor(private readonly productServiceSettingsService: ProductServiceSettingsService) {}

  @Post()
  @Permissions([Permission.CREATE_APPOINTMENT_PRODUCT_SERVICE_SETTING])
  @AuthClaims()
  create(@GetUser() user: GetUserDto, @Body() createSettingDto: CreateProductServiceSettingDto) {
    const { platformId } = user;
    return this.productServiceSettingsService.createSetting(platformId, createSettingDto);
  }

  @Get()
  @Permissions([Permission.GET_APPOINTMENT_PRODUCT_SERVICE_SETTINGS])
  @AuthClaims()
  findAll(@GetUser() user: GetUserDto, @Query() filter: FilterProductServiceSettingDto) {
    const { platformId } = user;
    return this.productServiceSettingsService.getListSettings(platformId, filter);
  }

  @Get(':productServiceId')
  @Permissions([Permission.GET_APPOINTMENT_PRODUCT_SERVICE_SETTINGS])
  @AuthClaims()
  findByProductServiceId(@GetUser() user: GetUserDto, @Param('productServiceId', ParseIntPipe) productServiceId: number) {
    const { platformId } = user;
    return this.productServiceSettingsService.findSettingByProductServiceId(platformId, productServiceId);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_APPOINTMENT_PRODUCT_SERVICE_SETTING])
  @AuthClaims()
  update(@Param('id', ParseIntPipe) id: number, @GetUser() user: GetUserDto, @Body() data: UpdateProductServiceSettingDto) {
    return this.productServiceSettingsService.updateSetting(user.platformId, id, data);
  }
}
