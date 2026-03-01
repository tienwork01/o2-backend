import { BOT_APPOINTMENT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller, Param, ParseIntPipe, Patch, Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateAppointmentDto } from '../dto/create-appointment.dto';
import { UpdateAppointmentDto } from '../dto/update-appointment.dto';
import { AppointmentsJobService } from './appointments-job.service';

@Controller('appointments')
@ApiTags('Schedule Appointment')
export class AppointmentsJobController {
  constructor(
    private readonly appointmentsJobService: AppointmentsJobService,
  ) { }

  @Post('appointment-job')
  @Permissions([Permission.CREATE_APPOINTMENT])
  @AuthClaims()
  create(@GetUser() user: GetUserDto, @Body() { creator, ...createBody }: CreateAppointmentDto) {
    if (user.id === BOT_APPOINTMENT.id || user.name === BOT_APPOINTMENT.name) {
      return this.appointmentsJobService.createAppointment({
        platformId: user.platformId,
        name: creator?.name || user.name,
        id: creator?.id || user.id,
        phone: creator?.phone || user.phone,
        avatarUrl: creator?.avatarUrl || user.avatarUrl,
      } as GetUserDto, createBody);
    }

    return this.appointmentsJobService.createAppointment(user, createBody);
  }

  @Patch('appointment-job/:id')
  @Permissions([Permission.UPDATE_APPOINTMENT])
  @AuthClaims()
  update(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() updateBody: UpdateAppointmentDto,
  ) {
    return this.appointmentsJobService.updateAppointment(
      id,
      user,
      updateBody,
    );
  }
}
