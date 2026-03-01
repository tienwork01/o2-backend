import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { CreateAppointmentNotificationDto, CreateNotificationDto } from './dto/create-notification-dto';
import { FilterNotificationDto, FilterNotificationDtoV2 } from './dto/filter-notification.dto';
import { NotificationService } from './notification.service';

@Controller('notifications')
@ApiTags('Notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) { }

  @Get()
  @Permissions([Permission.GET_NOTIFICATIONS])
  @AuthClaims()
  async findPagination(
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterNotificationDto,
  ) {
    const platformId = user?.platformId;
    return this.notificationService.findAll(platformId, filter);
  }

  @Get('v2')
  @Permissions([Permission.GET_NOTIFICATIONS])
  @AuthClaims()
  async findPaginationV2(
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterNotificationDtoV2,
  ) {
    const platformId = user?.platformId;
    return this.notificationService.findAllV2(platformId, filter);
  }

  @Get(':referenceCode')
  @Permissions([Permission.GET_NOTIFICATIONS])
  @AuthClaims()
  async findByReferenceCode(
    @Param('referenceCode') referenceCode: string,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.notificationService.findByReferenceCode(platformId, referenceCode);
  }

  @Post('appointment')
  @Permissions([Permission.CREATE_NOTIFICATION, Permission.SEND_SMS])
  @AuthClaims()
  createNotification(
    @GetUser() user: GetUserDto,
    @Body() data: CreateAppointmentNotificationDto,
  ) {
    return this.notificationService.createAppointmentNotification(user, data);
  }

  @Post('sms')
  @Permissions([Permission.CREATE_NOTIFICATION, Permission.SEND_SMS])
  @AuthClaims()
  createSMSNotification(
    @GetUser() user: GetUserDto,
    @Body() data: CreateNotificationDto,
  ) {
    return this.notificationService.createSMSNotification(user, data);
  }
}
