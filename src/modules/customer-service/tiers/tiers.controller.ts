import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TiersService } from './tiers.service';
import { CreateTierDto } from './dtos/create-tier.dto';
import { FilterTierDto } from './dtos/filter-tier.dto';
import { UpdateTierDto } from './dtos/update-tier.dto';
import { UpdateStatusTierDto } from './dtos/update-status-tier.dto';

@Controller('tiers')
@ApiTags('Tier')
export class TiersController {
  constructor(private readonly tiersService: TiersService) { }

  @Get()
  @Permissions([Permission.GET_CUSTOMER_TIERS])
  @AuthClaims()
  async getListTiers(@GetUser() user: GetUserDto, @Query() filter: FilterTierDto) {
    const platformId = user?.platformId;
    return this.tiersService.getListTiers(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_CUSTOMER_TIER])
  @AuthClaims()
  async createTier(@GetUser() user: GetUserDto, @Body() data: CreateTierDto) {
    const platformId = user?.platformId;

    return this.tiersService.createTier(platformId, data);
  }

  @Put(':id')
  @Permissions([Permission.UPDATE_CUSTOMER_TIER])
  @AuthClaims()
  async updateTier(
  @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateTierDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.tiersService.updateTier(id, platformId, data);
  }

  @Patch(':id/update-status')
  @Permissions([Permission.UPDATE_CUSTOMER_TIER])
  @AuthClaims()
  updateTierStatus(
  @Param('id') id: number,
    @Body() data: UpdateStatusTierDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.tiersService.updateTierStatus(id, platformId, data.isActive);
  }
}
