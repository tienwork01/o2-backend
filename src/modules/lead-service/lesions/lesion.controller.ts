import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { LesionService } from './lesion.service';
import { CreateLesionDto } from './dto/create-lesion.dto';
import { FilterLesionDto } from './dto/filter-lesion';
import { UpdateLesionDto } from './dto/update-lesion.dto';

@Controller('lesion')
@ApiTags('Lesion')
export class LesionController {
  constructor(private readonly lesionService: LesionService) { }

  @Get()
  @Permissions([Permission.GET_LESIONS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterLesionDto,
  ) {
    return this.lesionService.findAll(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_LESION])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateLesionDto,
  ) {
    return this.lesionService.create(user.platformId, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_LESION])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateLesionDto,
  ) {
    return this.lesionService.update(user.platformId, id, data);
  }

  @Get(':id')
  @Permissions([Permission.GET_LESION])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.lesionService.findById(user.platformId, id);
  }
}
