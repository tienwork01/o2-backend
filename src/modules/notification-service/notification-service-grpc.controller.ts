import { GetUserDto } from '@n-dtos';
import {
  Controller,
} from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { OtpDeliveryMethod } from '@prisma/client';
import { CreateNotificationDto, CreateNotificationForOTPRequestDto } from './notifications/dto/create-notification-dto';
import { NotificationService } from './notifications/notification.service';
import { SenderService } from './sender.service';

@Controller()
export class NotificationServiceGrpcController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly senderService: SenderService,
  ) { }

  @GrpcMethod('NotificationServices', 'createSMSNotification')
  async createSMSNotificationGrpc(data: {
    user: GetUserDto,
    body: CreateNotificationDto | CreateNotificationForOTPRequestDto
  }) {
    const { user, body } = data;
    const id = await this.notificationService.createSMSNotification(user, body);

    return {
      id,
    };
  }

  @GrpcMethod('NotificationServices', 'sendOtpToCustomer')
  async sendOtpToCustomerGrpc(data: {
    platformId: number,
    otpCode: string,
    data: {
      phone: string;
      email?: string;
      otpDeliveryMethod: OtpDeliveryMethod;
    }
  }) {
    await this.senderService.sendOtpToCustomer(data.platformId, data.otpCode, data.data);
  }

  @GrpcMethod('NotificationServices', 'sendSignatureWarning')
  async sendSignatureWarningGrpc(data: {
    date: string;
    data: {
      phone: string;
      email?: string;
      otpDeliveryMethod: OtpDeliveryMethod;
    }
  }) {
    // Note: platformId is not in the proto, using default or should be added to proto
    // For now, using 1 as default, but this should be fixed in the proto definition
    const platformId = 1;
    await this.senderService.sendSignatureWarning(platformId, data.date, data.data);
  }

  @GrpcMethod('NotificationServices', 'getLastNotificationChannelsByAppointmentIds')
  async getLastNotificationChannelsByAppointmentIdsGrpc(data: {
    platformId: number,
    appointmentIds: number[],
  }) {
    const result = await this.notificationService.getLastNotificationChannelsByAppointmentIds(data.platformId, data.appointmentIds);

    return {
      notifications: result,
    };
  }
}
