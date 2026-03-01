import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos/get-user.dto';
import {
  Body, Controller, Get, Param,
  ParseIntPipe, Patch, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterOptionStaffDto } from './dto/filter-option-staff.dto';
import { FilterQueueStaffDto } from './dto/filter-queue-staff.dto';
import { UpdateIsReceivingQueueStaffDto, UpdateIsWorkingQueueStaffDto } from './dto/update-queue-staff.dto';
import { QueueStaffService } from './queue-staff.service';

@Controller('queue-staffs')
@ApiTags('Queue-staffs')
export class QueueStaffController {
  constructor(private readonly queueStaffService: QueueStaffService) { }

  @Get('/options')
  @Permissions([Permission.GET_QUEUE_STAFFS])
  @AuthClaims()
  async getStaffByBranchAndTitle(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterOptionStaffDto,
  ) {
    return this.queueStaffService.getStaffByBranchAndTitle(user.platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_QUEUE_STAFF])
  @AuthClaims()
  async getOne(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Query('branchId', ParseIntPipe) branchId: number,
  ) {
    const platformId = user?.platformId;
    return this.queueStaffService.getOne(platformId, id, branchId);
  }

  @Patch(':id')
  @Permissions([Permission.GET_QUEUE_STAFFS])
  @AuthClaims()
  async update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateIsReceivingQueueStaffDto,
  ) {
    const platformId = user?.platformId;
    return this.queueStaffService.updateIsReceiving(platformId, id, data);
  }

  @Patch(':id/working')
  @Permissions([Permission.GET_QUEUE_STAFFS])
  @AuthClaims()
  async updateIsWorking(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateIsWorkingQueueStaffDto,
  ) {
    const platformId = user?.platformId;
    return this.queueStaffService.updateIsWorking(platformId, id, data);
  }

  @Get()
  @Permissions([Permission.GET_QUEUE_STAFFS])
  @AuthClaims()
  getStaffByQueueAndName(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterQueueStaffDto,
  ) {
    return this.queueStaffService.getStaffByQueueAndName(user.platformId, filter);
  }
}
