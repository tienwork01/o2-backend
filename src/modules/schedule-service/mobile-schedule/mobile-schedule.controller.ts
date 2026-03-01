import { AuthMobileToken, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller, Get, Param, Patch, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { FilterMobileAppointmentDto } from './dto/filter-mobile-appointment.dto';
import { FilterMobileAvailableDatesDto } from './dto/filter-mobile-available-dates.dto';
import { FilterMobileAvailableShiftsDto, FilterMobileAvailableStaffsDto } from './dto/filter-mobile-available-shifts.dto';
import { FilterMobileScheduleDto } from './dto/filter-mobile-schedule.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { MobileScheduleService } from './mobile-schedule.service';

@Controller('mobile-schedule')
@ApiTags('Mobile Customers')
export class MobileScheduleController {
  constructor(private readonly mobileScheduleService: MobileScheduleService) { }

  @Get()
  @AuthMobileToken()
  async getListScheduleByUserId(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterMobileScheduleDto,
  ) {
    return this.mobileScheduleService.getListScheduleByUserId(user.platformId, filter);
  }

  @Get('product-services')
  @AuthMobileToken()
  async getListProductService(
    @GetUser() user: GetUserDto,
  ) {
    return this.mobileScheduleService.getListProductService(user.platformId);
  }

  @Get('available-dates')
  @AuthMobileToken()
  async getListAvailableDates(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterMobileAvailableDatesDto,
  ) {
    return this.mobileScheduleService.getListAvailableDates(user.platformId, filter);
  }

  @Get('recent-appointments')
  @AuthMobileToken()
  async getListAppointmentByCustomerId(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterMobileAppointmentDto,
  ) {
    return this.mobileScheduleService.getListAppointmentByCustomerId(user, filter);
  }

  @Get('upcoming-appointments')
  @AuthMobileToken()
  async getListUpcomingAppointmentByCustomerId(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterMobileAppointmentDto,
  ) {
    return this.mobileScheduleService.getListUpcomingAppointmentByCustomerId(user, filter);
  }

  @Get('available-shifts')
  @AuthMobileToken()
  async getListAvailableShifts(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterMobileAvailableShiftsDto,
  ) {
    const { platformId } = user;
    return this.mobileScheduleService.getListAvailableShifts(platformId, filter);
  }

  @Get('available-doctors')
  @AuthMobileToken()
  async getListAvailableDoctors(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterMobileAvailableStaffsDto,
  ) {
    return this.mobileScheduleService.getListAvailableDoctors(user, filter);
  }

  @Get('available-nurses')
  @AuthMobileToken()
  async getListAvailableNurses(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterMobileAvailableStaffsDto,
  ) {
    return this.mobileScheduleService.getListAvailableNurses(user, filter);
  }

  @Post('appointment')
  @AuthMobileToken()
  async createAppointment(
    @GetUser() user: GetUserDto,
    @Body() data: CreateAppointmentDto,
  ) {
    return this.mobileScheduleService.createAppointmentByAppointmentsService(user, data);
  }

  @Get(':appointmentId')
  @AuthMobileToken()
  async getAppointment(
    @GetUser() user: GetUserDto,
    @Param('appointmentId') appointmentId: number,
  ) {
    return this.mobileScheduleService.getAppointmentById(user, appointmentId);
  }

  @Patch(':appointmentId/cancel')
  @AuthMobileToken()
  async cancelAppointment(
    @GetUser() user: GetUserDto,
    @Param('appointmentId') appointmentId: number,
  ) {
    return this.mobileScheduleService.cancelAppointment(user, appointmentId);
  }

  @Patch(':appointmentId')
  @AuthMobileToken()
  async updateAppointment(
    @GetUser() user: GetUserDto,
    @Param('appointmentId') appointmentId: number,
    @Body() data: UpdateAppointmentDto,
  ) {
    return this.mobileScheduleService.updateAppointment(user, appointmentId, data);
  }
}
