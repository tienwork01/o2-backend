import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { CreateQueueTypeDto } from './dto/create-queue-type.dto';
import { QueueTypeService } from './queue-type.service';
import { FilterQueueTypeDto } from './dto/filter-queue-type.dto';
import { UpdateQueueTypeDto } from './dto/update-queue-type.dto';

@Controller('queue-types')
@ApiTags('Queue-types')
export class QueueTypeController {
  constructor(private readonly queueTypeService: QueueTypeService) { }

  @Get()
  @Permissions([Permission.GET_QUEUE_TYPES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterQueueTypeDto,
  ) {
    const { platformId } = user;
    return this.queueTypeService.findAll(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_QUEUE_TYPE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createQueueDto: CreateQueueTypeDto,
  ) {
    const platformId = user?.platformId;
    return this.queueTypeService.createQueueType(createQueueDto, platformId);
  }

  @Get(':id')
  @Permissions([Permission.GET_QUEUE_TYPE])
  @AuthClaims()
  async getById(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.queueTypeService.getById(platformId, id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_QUEUE_TYPE])
  @AuthClaims()
  async update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateQueueTypeDto,
  ) {
    const platformId = user?.platformId;
    return this.queueTypeService.updateQueueType(platformId, id, data);
  }
}
