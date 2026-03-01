import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { ReadinessCriteriaService } from './readiness-criteria.service';
import { CreateReadinessCriteriaDto } from './dto/create-readiness-criteria.dto';
import { UpdateReadinessCriteriaDto } from './dto/update-readiness-criteria.dto';
import { FilterReadinessCriteriaDto } from './dto/filter-readiness-criteria.dto';

@Controller('readiness-criteria')
@ApiTags('Lead Readiness Criteria')
export class ReadinessCriteriaController {
  constructor(private readonly readinessCriteriaService: ReadinessCriteriaService) { }

  @Get()
  @Permissions([Permission.GET_LEAD_READINESS_CRITERIAS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterReadinessCriteriaDto,
  ) {
    return this.readinessCriteriaService.findAll(user.platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_LEAD_READINESS_CRITERIA])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.readinessCriteriaService.findById(user.platformId, id);
  }

  @Post()
  // @Permissions([Permission.CREATE_LEAD_READINESS_CRITERIA])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateReadinessCriteriaDto,
  ) {
    return this.readinessCriteriaService.create(user.platformId, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_LEAD_READINESS_CRITERIA])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateReadinessCriteriaDto,
  ) {
    return this.readinessCriteriaService.update(user.platformId, id, data);
  }
}
