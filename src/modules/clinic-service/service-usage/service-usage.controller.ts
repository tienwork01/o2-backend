import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { ServiceUsageService } from './service-usage.service';
import { FilterServiceUsageDto } from './dto/filter-service-usage.dto';
import { CreateServiceUsageDto } from './dto/create-service-usage.dto';
import { UpdateServiceUsageCreatorDto } from './dto/update-service-usage-creator.dto';

@Controller('service-usage')
@ApiTags('Service-usage')
export class ServiceUsageController {
  constructor(private readonly serviceUsageService: ServiceUsageService) { }

  @Get()
  @Permissions([Permission.GET_SERVICE_USAGE])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterServiceUsageDto,
  ) {
    const { platformId } = user;
    return this.serviceUsageService.findAll(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_SERVICE_USAGE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createServiceUsageDto: CreateServiceUsageDto,
  ) {
    const platformId = user?.platformId;
    return this.serviceUsageService.create(createServiceUsageDto, platformId, user.id, user.name, user.titleIds[0]);
  }

  @Patch(':productId/cancel')
  @Permissions([Permission.UPDATE_SERVICE_USAGE])
  @AuthClaims()
  async cancel(
  @Param('productId', ParseIntPipe) productId: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.serviceUsageService.cancel(platformId, productId);
  }

  @Patch(':productId/complete')
  @Permissions([Permission.UPDATE_SERVICE_USAGE])
  @AuthClaims()
  async complete(
  @Param('productId', ParseIntPipe) productId: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.serviceUsageService.complete(platformId, productId);
  }

  @Patch(':id/creator')
  @Permissions([Permission.UPDATE_SERVICE_USAGE_CREATOR])
  @AuthClaims()
  async updateCreator(
  @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateServiceUsageCreatorDto,
    @GetUser() user: GetUserDto,
  ) {
    const result = await this.serviceUsageService.updateCreator(user.platformId, id, data);
    return result;
  }
}
