import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller, Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AssignedTitleService } from './assigned-title.service';
import { CreateAssignedTitleDto } from './dto/create-assigned-title.dto';
import { FilterAssignedTitleDto } from './dto/filter-assigned-title.dto';
import { UpdateAssignedTitleDto } from './dto/update-assigned-title.dto';

@ApiTags('Assigned Title')
@Controller('assigned-titles')
export class AssignedTitleController {
  constructor(private readonly assignedTitleService: AssignedTitleService) { }

  @Post()
  @Permissions([Permission.CREATE_ASSIGNED_TITLE])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() body: CreateAssignedTitleDto,
  ) {
    return this.assignedTitleService.create(user.platformId, body);
  }

  @Get('option')
  @Permissions([Permission.GET_ASSIGNED_TITLES])
  @AuthClaims()
  findAllWithoutPagination(
  @GetUser() user: GetUserDto,
  ) {
    return this.assignedTitleService.getAllAssignedTitles(user.platformId);
  }

  @Get()
  @Permissions([Permission.GET_ASSIGNED_TITLES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterAssignedTitleDto,
  ) {
    return this.assignedTitleService.findAll(user.platformId, filter);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_ASSIGNED_TITLE])
  @AuthClaims()
  update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateAssignedTitleDto,
  ) {
    return this.assignedTitleService.update(user.platformId, id, data);
  }
}
