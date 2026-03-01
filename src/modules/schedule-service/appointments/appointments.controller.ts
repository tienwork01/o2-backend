import { BOT_APPOINTMENT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import {
  Body,
  Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { AvailableShiftsForAppointmentsService } from './available-shifts-for-appointments/available-shifts-for-appointments.service';
import { FilterAvailableStaffsDto } from './available-shifts-for-appointments/dto/filter-available-staffs.dto';
import { CreateAppointmentsService } from './create-appointments.service';
import { CheckAppointmentDto } from './dto/check-appointment.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { FilterAppointmentDto, FilterAppointmentGroupByDateAndShiftIdDto, FilterAppointmentByCustomerIdDto } from './dto/filter-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { ListAppointmentsService } from './list-appointments.service';
import { UpdateAppointmentsService } from './update-appointments.service';

@Controller('appointments')
@ApiTags('Schedule Appointment')
export class AppointmentsController {
  constructor(
    private readonly appointmentsService: AppointmentsService,
    private readonly listAppointmentsService: ListAppointmentsService,
    private readonly createAppointmentsService: CreateAppointmentsService,
    private readonly updateAppointmentsService: UpdateAppointmentsService,
    private readonly streamingService: StreamingService,
    private readonly availableShiftsForAppointmentsService: AvailableShiftsForAppointmentsService,
  ) { }

  @UseInterceptors(CacheInterceptor)
  @CacheTTL(60 * 60)
  @Get('summary-card')
  @Permissions([Permission.GET_APPOINTMENTS])
  @AuthClaims()
  async summaryCard(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterAppointmentDto,
  ) {
    const platformId = user?.platformId;
    return this.listAppointmentsService.getSummaryCard(platformId, filter);
  }

  @UseInterceptors(CacheInterceptor)
  @CacheTTL(60 * 60)
  @Get('summary-card/me')
  @Permissions([Permission.GET_MY_APPOINTMENTS])
  @AuthClaims()
  async summaryCardByMe(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterAppointmentGroupByDateAndShiftIdDto,
  ) {
    return this.listAppointmentsService.getSummaryCardByMe(user, filter);
  }

  @Get('export')
  @Permissions([Permission.GET_APPOINTMENTS])
  @AuthClaims()
  async export(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterAppointmentDto,
  ) {
    const platformId = user?.platformId;
    return this.listAppointmentsService.exportListAppointments(platformId, filter);
  }

  @Get()
  @Permissions([Permission.GET_APPOINTMENTS, Permission.GET_MY_APPOINTMENTS])
  @AuthClaims()
  async getListAppointments(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterAppointmentDto,
  ) {
    const platformId = user?.platformId;
    return this.listAppointmentsService.getListAppointments(platformId, filter);
  }

  @Get('group-by-date-and-shift-id')
  @Permissions([Permission.GET_APPOINTMENTS, Permission.GET_MY_APPOINTMENTS])
  @AuthClaims()
  async getListAppointmentsGroupByDateAndShiftId(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterAppointmentGroupByDateAndShiftIdDto,
  ) {
    return this.listAppointmentsService.getListAppointmentsGroupByDateAndShiftId(user, filter);
  }

  @Get('available-staffs-for-appointments')
  @Permissions([Permission.GET_APPOINTMENTS])
  @AuthClaims()
  async getListAvailableStaffsForAppointments(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterAvailableStaffsDto,
  ) {
    return this.availableShiftsForAppointmentsService.getListAvailableStaffsForAppointments(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_APPOINTMENT])
  @AuthClaims()
  create(@GetUser() user: GetUserDto, @Body() { creator, ...createBody }: CreateAppointmentDto) {
    if (user.id === BOT_APPOINTMENT.id || user.name === BOT_APPOINTMENT.name) {
      return this.appointmentsService.create({
        platformId: user.id,
        name: creator.name || user.name,
        id: creator.id || user.id,
        phone: creator.phone || user.phone,
        avatarUrl: creator.avatarUrl || user.avatarUrl,
      } as GetUserDto, createBody);
    }

    return this.createAppointmentsService.create(user, createBody);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_APPOINTMENT])
  @AuthClaims()
  update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() updateBody: UpdateAppointmentDto,
  ) {
    if (user.id === BOT_APPOINTMENT.id || user.name === BOT_APPOINTMENT.name) {
      return this.updateAppointmentsService.updateCreator(id, {
        platformId: user.id,
        name: updateBody?.creator.name || user.name,
        id: updateBody?.creator.id || user.id,
        phone: updateBody?.creator.phone || user.phone,
        avatarUrl: updateBody?.creator.avatarUrl || user.avatarUrl,
      } as GetUserDto);
    }

    return this.updateAppointmentsService.updateAppointment(
      id,
      user,
      updateBody,
    );
  }

  @Get('users/:customerId')
  // @Permissions([Permission.GET_APPOINTMENTS])
  @AuthClaims()
  async getAppointmentByCustomerId(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
    @Query() filter: FilterAppointmentByCustomerIdDto,
  ) {
    const platformId = user?.platformId;
    return this.appointmentsService.getAppointmentByCustomerId(platformId, customerId, filter.date, filter.branchId);
  }

  @Get(':id')
  // @Permissions([Permission.GET_APPOINTMENTS])
  @AuthClaims()
  async getAppointmentById(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const platformId = user?.platformId;
    return this.appointmentsService.getAppointmentById(platformId, id);
  }

  @Get('check-appointment/:customerId')
  @Permissions([Permission.GET_APPOINTMENTS])
  @AuthClaims()
  async checkAppointment(
  @Param('customerId', ParseIntPipe) customerId: number,
    @GetUser() user: GetUserDto,
    @Query() filter: CheckAppointmentDto,
  ) {
    return this.appointmentsService.checkCustomerAppointment(user.platformId, customerId, filter);
  }
}
