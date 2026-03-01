import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { LeadTypeService } from './lead-type.service';
import { CreateLeadTypeDto, UpdateLeadTypeDto } from './dto/create-lead-type.dto';
import { FilterLeadTypeDto } from './dto/filter-lead-type';

@Controller('lead-type')
@ApiTags('Lead Type')
export class LeadTypeController {
  constructor(private readonly leadTypeService: LeadTypeService) { }

  @Get()
  @Permissions([Permission.GET_LEAD_TYPES])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterLeadTypeDto,
  ) {
    return this.leadTypeService.findAll(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_LEAD_TYPE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateLeadTypeDto,
  ) {
    return this.leadTypeService.create(user.platformId, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_LEAD_TYPE])
  @AuthClaims()
  async update(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number, @Body() data: UpdateLeadTypeDto) {
    return this.leadTypeService.update(user.platformId, id, data);
  }
}
