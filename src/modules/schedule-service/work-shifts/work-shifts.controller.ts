import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Body,
  Controller, Get, Param, ParseIntPipe, Post, Put, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateWorkShiftDto } from './dtos/create-work-shift.dto';
import { FilterWorkScheduleDto } from './dtos/filter-work-shift.dto';
import { UpdateWorkShiftDto } from './dtos/update-work-shift.dto';
import { WorkShiftsService } from './work-shifts.service';
import { FilterMonthlyAvailabilityDto } from './dtos/filter-monthly-availability';
import { AvailableShiftsForAppointmentsService } from '../appointments/available-shifts-for-appointments/available-shifts-for-appointments.service';
import { FilterAvailableShiftsForAppointmentsDto } from '../appointments/available-shifts-for-appointments/dto/filter-work-shift-availability.dto';

@Controller('work-shifts')
@ApiTags('Work Shifts')
export class WorkShiftsController {
  constructor(
    private readonly workShiftsService: WorkShiftsService,
    private readonly availableShiftsForAppointmentsService: AvailableShiftsForAppointmentsService,
  ) { }

  @Get()
  @Permissions([Permission.GET_WORK_SHIFTS])
  @AuthClaims()
  async getListWorkShifts(
  @GetUser() currentUser: GetUserDto,
    @Query() { page, pageSize }: PaginationParamsDto,
    @Query() filter: FilterWorkScheduleDto,
  ) {
    const platformId = currentUser?.platformId;
    return this.workShiftsService.getListWorkShifts(platformId, page, pageSize, filter);
  }

  @Get('availability')
  @Permissions([Permission.GET_WORK_SHIFTS])
  @AuthClaims()
  async getAvailabilityWorkShifts(
  @GetUser() currentUser: GetUserDto,
    @Query() filter: FilterAvailableShiftsForAppointmentsDto,
  ) {
    const platformId = currentUser?.platformId;
    return this.availableShiftsForAppointmentsService.getListAvailableShiftsForAppointments(platformId, filter);
  }

  @Get('monthly-availability')
  @Permissions([Permission.GET_WORK_SHIFTS])
  @AuthClaims()
  async getMonthlyAvailability(
  @GetUser() currentUser: GetUserDto,
    @Query() filter: FilterMonthlyAvailabilityDto,
  ) {
    const platformId = currentUser?.platformId;
    return this.workShiftsService.getMonthlyAvailability(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_WORK_SHIFT])
  @AuthClaims()
  async createWorkShift(@GetUser() currentUser: GetUserDto, @Body() data: CreateWorkShiftDto) {
    const platformId = currentUser?.platformId;

    return this.workShiftsService.createWorkShift(platformId, data);
  }

  @Put(':id')
  @Permissions([Permission.UPDATE_WORK_SHIFT])
  @AuthClaims()
  async updateWorkShift(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateWorkShiftDto,
  ) {
    const platformId = user?.platformId;
    return this.workShiftsService.updateWorkShift(platformId, id, data);
  }
}
