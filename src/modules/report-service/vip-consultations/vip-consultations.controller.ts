import {
  Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, Delete,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';
import { VipConsultationService } from './vip-consultations.service';
import { CreateVipConsultationDto } from './dtos/create-vip-consultations.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterVipConsultationDto, FilterVipConsultationParams } from './dtos/filter-vip-consultations.dto';
import { UpdateVipConsultationDto } from './dtos/update-vip-consultations.dto';

@Controller('vip-consultations')
@ApiTags('vip-consultations')
export class VipConsultationController {
  constructor(private readonly vipConsultationService: VipConsultationService) { }

  @Get()
  @Permissions([Permission.REPORT_GET_VIP_CONSULTATION])
  @AuthClaims()
  async getList(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterVipConsultationDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    try {
      const platformId = user?.platformId;

      const newFilter: FilterVipConsultationParams = filter;

      return await this.vipConsultationService.getList(platformId, page, pageSize, newFilter);
    } catch (error) {
      return error;
    }
  }

  @Post()
  @Permissions([Permission.REPORT_CREATE_VIP_CONSULTATION])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateVipConsultationDto,
  ) {
    const platformId = user?.platformId;
    const creatorInfo: CreatorInfo = {
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };

    return this.vipConsultationService.create(platformId, data, creatorInfo);
  }

  @Put(':id')
  @Permissions([Permission.REPORT_UPDATE_VIP_CONSULTATION])
  @AuthClaims()
  async update(
  @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateVipConsultationDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;

    const creatorInfo: CreatorInfo = {
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };
    return this.vipConsultationService.update(id, platformId, data, creatorInfo);
  }

  @Delete(':id')
  @Permissions([Permission.REPORT_DELETE_VIP_CONSULTATION])
  @AuthClaims()
  async delete(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;

    const creatorInfo: CreatorInfo = {
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };
    return this.vipConsultationService.delete(id, platformId, creatorInfo);
  }
}
