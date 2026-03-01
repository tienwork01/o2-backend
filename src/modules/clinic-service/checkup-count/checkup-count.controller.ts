import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { CheckupCountService } from './checkup-count.service';
import { FilterCheckupCountDto } from './dto/filter-checkup-count.dto';
import { CreateCheckupCountDto } from './dto/create-checkup-count.dto';
import { UpdateCheckupCountDto } from './dto/update-checkup-count.dto';

@Controller('checkup-counts')
@ApiTags('Checkup-counts')
export class CheckupCountController {
  constructor(private readonly checkupCountService: CheckupCountService) { }

  @Get()
  @Permissions([Permission.GET_PRIORITIZED_CHECKUP_COUNTS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterCheckupCountDto,
  ) {
    const { platformId } = user;
    return this.checkupCountService.findAll(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_PRIORITIZED_CHECKUP_COUNT])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createQueueDto: CreateCheckupCountDto,
  ) {
    const platformId = user?.platformId;
    return this.checkupCountService.create(createQueueDto, platformId);
  }

  @Get(':id')
  @Permissions([Permission.GET_PRIORITIZED_CHECKUP_COUNT])
  @AuthClaims()
  async getById(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.checkupCountService.getById(platformId, id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_PRIORITIZED_CHECKUP_COUNT])
  @AuthClaims()
  async update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateCheckupCountDto,
  ) {
    const platformId = user?.platformId;
    return this.checkupCountService.update(platformId, id, data);
  }
}
