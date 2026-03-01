import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { ReadinessStageService } from './readiness-stage.service';
import { CreateReadinessStageDto } from './dto/create-readiness-stage.dto';
import { UpdateReadinessStageDto } from './dto/update-readiness-stage.dto';
import { FilterReadinessStageDto } from './dto/filter-readiness-stage.dto';

@Controller('readiness-stage')
@ApiTags('Lead Readiness Stage')
export class ReadinessStageController {
  constructor(private readonly readinessStageService: ReadinessStageService) { }

  @Get()
  // @Permissions([Permission.GET_LEAD_READINESS_STAGES])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterReadinessStageDto,
  ) {
    return this.readinessStageService.findAll(user.platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_LEAD_READINESS_STAGE])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.readinessStageService.findById(user.platformId, id);
  }

  @Post()
  @Permissions([Permission.CREATE_LEAD_READINESS_STAGE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateReadinessStageDto,
  ) {
    return this.readinessStageService.create(user.platformId, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_LEAD_READINESS_STAGE])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateReadinessStageDto,
  ) {
    return this.readinessStageService.update(user.platformId, id, data);
  }
}
