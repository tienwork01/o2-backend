import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { QueueService } from './queue.service';
import { CreateQueueDto } from './dto/create-queue.dto';
import { FilterQueueDto } from './dto/filter-queue.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';

@Controller('queues')
@ApiTags('Queues')
export class QueueController {
  constructor(private readonly queueService: QueueService) { }

  @Get()
  @Permissions([Permission.GET_QUEUES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterQueueDto,
  ) {
    const { platformId } = user;
    return this.queueService.findAll(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_QUEUE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createQueueDto: CreateQueueDto,
  ) {
    const platformId = user?.platformId;
    return this.queueService.createQueue(createQueueDto, platformId);
  }

  @Get(':id')
  @Permissions([Permission.GET_QUEUE])
  @AuthClaims()
  async getById(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.queueService.getById(platformId, id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_QUEUE])
  @AuthClaims()
  async update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateQueueDto,
  ) {
    const platformId = user?.platformId;
    return this.queueService.updateQueue(platformId, id, data);
  }
}
