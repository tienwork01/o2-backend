import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Post,
  Put,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { ChecklistService } from './checklist.service';
import { CreateChecklistDto } from './dto/create-checklist.dto';
import { UpdateChecklistDto } from './dto/update-checklist.dto';

@Controller('checklist')
@ApiTags('Lead Service Checklist')
export class ChecklistController {
  constructor(private readonly checklistService: ChecklistService) { }

  @Get()
  @Permissions([Permission.BFF_GET_CHECKLIST_SETTINGS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
  ) {
    return this.checklistService.findAll(user.platformId);
  }

  @Get('by-lead/:leadId')
  @Permissions([Permission.GET_CHECKLIST])
  @AuthClaims()
  async findAllWithByLeadId(
  @GetUser() user: GetUserDto,
  @Param('leadId', ParseIntPipe) leadId: number,
  ) {
    return this.checklistService.findAllWithByLeadId(user.platformId, leadId);
  }

  @Post()
  @Permissions([Permission.CREATE_CHECKLIST])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createChecklistDto: CreateChecklistDto,
  ) {
    return this.checklistService.create(user.platformId, createChecklistDto);
  }

  @Put(':id')
  @Permissions([Permission.UPDATE_CHECKLIST])
  @AuthClaims()
  async update(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number, @Body() updateChecklistDto: UpdateChecklistDto) {
    return this.checklistService.updateById(user.platformId, id, updateChecklistDto);
  }

  @Delete(':id')
  @Permissions([Permission.DELETE_CHECKLIST])
  @AuthClaims()
  async delete(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number) {
    return this.checklistService.deleteById(user.platformId, id);
  }
}
