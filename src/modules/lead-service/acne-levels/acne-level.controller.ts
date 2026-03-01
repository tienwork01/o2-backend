import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { AcneLevelService } from './acne-level.service';
import { CreateAcneLevelDto } from './dto/create-acne-level.dto';
import { FilterAcneLevelDto } from './dto/filter-acne-level';
import { UpdateAcneLevelDto } from './dto/update-acne-level.dto';

@Controller('acne-level')
@ApiTags('Acne Level')
export class AcneLevelController {
  constructor(private readonly acneLevelService: AcneLevelService) { }

  @Get()
  @Permissions([Permission.GET_ACNE_LEVELS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterAcneLevelDto,
  ) {
    return this.acneLevelService.findAll(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_ACNE_LEVEL])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateAcneLevelDto,
  ) {
    return this.acneLevelService.create(user.platformId, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_ACNE_LEVEL])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateAcneLevelDto,
  ) {
    return this.acneLevelService.update(user.platformId, id, data);
  }

  @Get(':id')
  @Permissions([Permission.GET_ACNE_LEVEL])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.acneLevelService.findById(user.platformId, id);
  }
}
