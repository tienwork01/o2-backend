import {
  Body, Controller, Get, Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { ConfigurationService } from './configuration.service';
import { UpsertConfigurationsDto } from './dtos/upsert-configuration.dto';
import { FilterConfigurationDto } from './dtos/filter-configuration.dto';

@ApiTags('Purchasing Configurations')
@ApiBearerAuth()

@Controller('purchasing-configurations')
export class ConfigurationController {
  constructor(private readonly configurationService: ConfigurationService) {}

  @Get()
  @Permissions([Permission.GET_PURCHASING_CONFIGURATIONS])
  @AuthClaims()
  async findMany(@GetUser() user: GetUserDto, @Query() query: FilterConfigurationDto) {
    return this.configurationService.findMany(user.platformId, query);
  }

  @Patch()
  @Permissions([Permission.UPDATE_PURCHASING_CONFIGURATION])
  @AuthClaims()
  async upsert(
  @GetUser() user: GetUserDto,
    @Body() body: UpsertConfigurationsDto,
  ) {
    return this.configurationService.updateMany(user, body);
  }
}
