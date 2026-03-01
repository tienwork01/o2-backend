import {
  Controller, Get, Post, Body, Patch, Query, Param, ParseIntPipe,
} from '@nestjs/common';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { SettingsService } from './settings.service';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { FilterSettingDto } from './dto/filter-setting.dto';

@Controller('appointment-settings')
@ApiTags('Schedule Settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Post()
  @Permissions([Permission.CREATE_APPOINTMENT_SETTING])
  @AuthClaims()
  create(@GetUser() user: GetUserDto, @Body() createSettingDto: CreateSettingDto) {
    const { platformId } = user;
    return this.settingsService.createSetting(platformId, createSettingDto);
  }

  @Get()
  @Permissions([Permission.GET_APPOINTMENT_SETTINGS])
  @AuthClaims()
  findAll(@GetUser() user: GetUserDto, @Query() filter: FilterSettingDto) {
    const { platformId } = user;
    return this.settingsService.getListSettings(platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_APPOINTMENT_SETTINGS])
  @AuthClaims()
  getById(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const { platformId } = user;
    return this.settingsService.getSettingById(platformId, id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_APPOINTMENT_SETTING])
  @AuthClaims()
  update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateSettingDto,
  ) {
    const { platformId } = user;
    return this.settingsService.updateSetting(platformId, id, data);
  }
}
