import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { CampaignService } from './campaign.service';
import { CreateCampaignDto, UpdateCampaignDto } from './dto/create-campaign.dto';
import { FilterCampaignDto } from './dto/filter-campaign';

@Controller('campaign')
@ApiTags('Campaign')
export class CampaignController {
  constructor(private readonly campaignService: CampaignService) { }

  @Get()
  @Permissions([Permission.GET_CAMPAIGNS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterCampaignDto,
  ) {
    return this.campaignService.findAll(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_CAMPAIGN])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateCampaignDto,
  ) {
    return this.campaignService.create(user.platformId, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_CAMPAIGN])
  @AuthClaims()
  async update(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number, @Body() data: UpdateCampaignDto) {
    return this.campaignService.update(user.platformId, id, data);
  }
}
