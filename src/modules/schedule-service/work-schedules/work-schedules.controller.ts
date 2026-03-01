import {
  Controller, Get, Post, Body, Query,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';

import { DateRangeDto, GetUserDto } from '@n-dtos';
import { WorkSchedulesService } from './work-schedules.service';
import { FilterWorkScheduleDto, FilterWorkScheduleOverlapByStaffDto, ToggleWorkScheduleDto } from './dtos';
import { WorkScheduleEntity } from './entities/work-schedule.entity';
import { TemplateWorkSchedulesParamsDto } from './dtos/template-work-schedules-params.dto';
import { CreateWorkScheduleDto } from './dtos/create-work-schedule.dto';

@Controller('work-schedules')
@ApiTags('Work Schedules')
export class WorkSchedulesController {
  constructor(private readonly workSchedulesService: WorkSchedulesService) {}

  @Post()
  @Permissions([Permission.TOGGLE_WORK_SCHEDULE])
  @AuthClaims()
  @ApiCreatedResponse({ type: WorkScheduleEntity })
  toggle(@GetUser() user: GetUserDto, @Body() createWorkScheduleDto: ToggleWorkScheduleDto) {
    return this.workSchedulesService.toggleSchedule(user.platformId, createWorkScheduleDto);
  }

  @Post('bulk-toggle/activation')
  @Permissions([Permission.TOGGLE_WORK_SCHEDULE])
  @AuthClaims()
  @ApiCreatedResponse({ type: WorkScheduleEntity })
  bulkToggleActivation(@GetUser() user: GetUserDto, @Body() toggleWorkScheduleDto: Omit<ToggleWorkScheduleDto, 'shiftId'>) {
    return this.workSchedulesService.bulkToggleScheduleActivation(user.platformId, toggleWorkScheduleDto);
  }

  @Post('bulk-toggle/bookable')
  @Permissions([Permission.TOGGLE_WORK_SCHEDULE])
  @AuthClaims()
  @ApiCreatedResponse({ type: WorkScheduleEntity })
  bulkToggleBookable(@GetUser() user: GetUserDto, @Body() toggleWorkScheduleDto: Omit<ToggleWorkScheduleDto, 'shiftId'>) {
    return this.workSchedulesService.bulkToggleScheduleBookable(user.platformId, toggleWorkScheduleDto);
  }

  @Get()
  @Permissions([Permission.GET_WORK_SCHEDULES])
  @AuthClaims()
  @ApiOkResponse({ type: WorkScheduleEntity, isArray: true })
  findAll(@GetUser() user: GetUserDto, @Query() dateRange: DateRangeDto, @Query() filter: FilterWorkScheduleDto) {
    return this.workSchedulesService.getListSchedule(user.platformId, user.branchIds, dateRange, filter);
  }

  @Get('overlap-by-staffs')
  @Permissions([Permission.GET_WORK_SCHEDULES])
  @AuthClaims()
  @ApiOkResponse({ type: WorkScheduleEntity, isArray: true })
  getOverlapScheduleByStaff(@GetUser() user: GetUserDto, @Query() filter: FilterWorkScheduleOverlapByStaffDto) {
    return this.workSchedulesService.getListOverlapScheduleByStaff(user.platformId, filter);
  }

  @Get('template')
  @Permissions([Permission.GET_WORK_SCHEDULES])
  @AuthClaims()
  getTemplateSchedule(@GetUser() user: GetUserDto, @Query() filter: TemplateWorkSchedulesParamsDto) {
    return this.workSchedulesService.getTemplateSchedule(user.platformId, filter);
  }

  @Get('export')
  @Permissions([Permission.GET_WORK_SCHEDULES])
  @AuthClaims()
  @ApiOkResponse({ type: WorkScheduleEntity, isArray: true })
  exportSchedule(@GetUser() user: GetUserDto, @Query() dateRange: DateRangeDto, @Query() filter: FilterWorkScheduleDto) {
    return this.workSchedulesService.exportSchedule(user.platformId, dateRange, filter);
  }

  @Post('import')
  @Permissions([Permission.GET_WORK_SCHEDULES])
  @AuthClaims()
  import(@GetUser() user: GetUserDto, @Body() createWorkScheduleDto: CreateWorkScheduleDto[]) {
    return this.workSchedulesService.createMany(user.platformId, createWorkScheduleDto);
  }
}
