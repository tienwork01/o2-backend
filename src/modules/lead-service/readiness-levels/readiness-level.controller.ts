import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { ReadinessLevelService } from './readiness-level.service';
import { CreateReadinessLevelDto } from './dto/create-readiness-level.dto';
import { UpdateReadinessLevelDto } from './dto/update-readiness-level.dto';
import { FilterReadinessLevelDto } from './dto/filter-readiness-level.dto';

@Controller('readiness-level')
@ApiTags('Lead Readiness Level')
export class ReadinessLevelController {
  constructor(private readonly readinessLevelService: ReadinessLevelService) { }

  @Get()
  // @Permissions([Permission.GET_LEAD_READINESS_LEVELS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterReadinessLevelDto,
  ) {
    return this.readinessLevelService.findAll(user.platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_LEAD_READINESS_LEVEL])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.readinessLevelService.findById(user.platformId, id);
  }

  @Post()
  @Permissions([Permission.CREATE_LEAD_READINESS_LEVEL])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateReadinessLevelDto,
  ) {
    return this.readinessLevelService.create(user.platformId, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_LEAD_READINESS_LEVEL])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateReadinessLevelDto,
  ) {
    return this.readinessLevelService.update(user.platformId, id, data);
  }
}
