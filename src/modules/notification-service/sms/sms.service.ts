import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAME, NOTIFICATIONS } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { logger } from '@n-utils';
import { formatPhoneNumberToSendSMS } from '@n-utils/format-phone.util';
import { NotificationStatus, Prisma } from '@prisma/client';
import axios from 'axios';
import moment from 'moment-timezone';
import { NotificationRepository } from '../notifications/notification.repository';
import { NotificationTemplateRepository } from '../notification-templates/notification-template.repository';
import {
  CreateNotificationBaseDto,
  CreateNotificationDto,
  CreateNotificationForOTPRequestDto,
  CreateNotificationForReExaminationDto,
  NotificationType as NotificationTypeEnum,
} from '../notifications/dto/create-notification-dto';
import { GetUserDto } from '@n-dtos';
import { ClientGrpc } from '@nestjs/microservices';
import { Inject } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import {
  FindCustomerByIdRequest,
  FindCustomerByIdResponse,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { NotificationSenderType } from '@prisma/client';

@Injectable()
export class SmsService {
  private customerGrpcClient;
  private readonly loggerTerminal = new Logger('SmsService');
  private readonly logger = logger({
    infoFile: 'notification-sms-info.log',
    errorFile: 'notification-sms-error.log',
  });

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly notificationTemplateRepository: NotificationTemplateRepository,
    @InjectQueue(QUEUE_NAME.SMS) private smsQueue: Queue,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
  ) {
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
  }

  /**
   * Send OTP to customer via SMS
   */
  public async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }) {
    const { phone } = data;

    const template = await this.notificationTemplateRepository.findOne(platformId, NOTIFICATIONS[NotificationTypeEnum.OTP]);

    const messageContent = template.message.replace('{{otp}}', otpCode);

    const createData: Prisma.NotificationServiceNotificationUncheckedCreateInput = {
      platformId,
      referenceCode: (data as CreateNotificationDto).visitId?.toString(),
      receiverId: 1,
      receiverName: 'Customer',
      receiverPhone: phone,
      templateId: template.id,
      message: messageContent,
      status: NotificationStatus.PENDING,
      senderType: NotificationSenderType.SYSTEM,
      senderId: 1,
      senderName: 'Send OTP to Customer',
    };

    const notification = await this.notificationRepository.create(createData);

    await this.smsQueue.add('sendSMS', { phone, message: messageContent, notificationId: notification.id });
  }

  /**
   * Create SMS notification
   */
  async createSMSNotification(creatorUser: GetUserDto, data: CreateNotificationDto | CreateNotificationForOTPRequestDto) {
    const { platformId } = creatorUser;
    const {
      receiverId, receiverName, receiverPhone, receiverEmail, type,
    } = data;

    const findCustomerByIdBody = new FindCustomerByIdRequest({
      platformId: creatorUser.platformId,
      customerId: receiverId,
    });

    const findCustomerById = this.customerGrpcClient.findCustomerById(findCustomerByIdBody);
    const findCustomerByIdResponse = new FindCustomerByIdResponse(await firstValueFrom(findCustomerById));

    const isSMSIncluded = findCustomerByIdResponse.notificationPreferences.some((pref) => pref.type === 'SMS');

    if (!isSMSIncluded) {
      throw new BaseException(Errors.NOTIFICATION.SMS_NOT_OPTED_IN);
    }

    const phone = receiverPhone.slice(-10);

    const template = await this.notificationTemplateRepository.findOne(platformId, NOTIFICATIONS[type]);

    let messageContent = (data as CreateNotificationDto).message || template.message;

    switch (type) {
      case 'OTP': {
        const dataNotification = data as CreateNotificationForOTPRequestDto;
        messageContent = messageContent.replace('{{otp}}', dataNotification.otp);
        break;
      }
      default:
        // REVIEW case would need clinicGrpcClient, handled in NotificationService
        break;
    }

    const createData: Prisma.NotificationServiceNotificationUncheckedCreateInput = {
      platformId: creatorUser.platformId,
      referenceCode: (data as CreateNotificationDto).visitId?.toString(),
      receiverId,
      receiverName,
      receiverPhone: phone,
      templateId: template.id,
      message: messageContent,
      status: NotificationStatus.PENDING,
      senderType: NotificationSenderType.USER,
      senderId: creatorUser.id,
      senderTitleId: creatorUser.titleIds[0],
      senderName: creatorUser.name,
    };

    if (receiverEmail) createData.receiverEmail = receiverEmail;

    const notification = await this.notificationRepository.create(createData);

    await this.smsQueue.add('sendSMS', { phone, message: messageContent, notificationId: notification.id });

    return notification.id;
  }

  /**
   * Create SMS notification base
   */
  async createSMSNotificationBase(data: CreateNotificationBaseDto) {
    const {
      receiverId, receiverName, receiverPhone, receiverEmail, message, referenceCode, templateId, senderType, platformId, senderId, senderName, senderTitleId,
    } = data;

    const findCustomerByIdBody = new FindCustomerByIdRequest({
      platformId,
      customerId: receiverId,
    });

    const findCustomerById = this.customerGrpcClient.findCustomerById(findCustomerByIdBody);
    const findCustomerByIdResponse = new FindCustomerByIdResponse(await firstValueFrom(findCustomerById));

    const isSMSIncluded = findCustomerByIdResponse.notificationPreferences.some((pref) => pref.type === 'SMS');

    if (!isSMSIncluded) {
      throw new BaseException(Errors.NOTIFICATION.SMS_NOT_OPTED_IN);
    }

    const phone = receiverPhone.slice(-10);

    const createData: Prisma.NotificationServiceNotificationUncheckedCreateInput = {
      platformId,
      referenceCode,
      receiverId,
      receiverName,
      receiverPhone: phone,
      templateId,
      message,
      status: NotificationStatus.PENDING,
      senderType,
      senderId,
      senderName,
      senderTitleId,
    };

    if (receiverEmail) createData.receiverEmail = receiverEmail;

    const notification = await this.notificationRepository.create(createData);

    await this.smsQueue.add('sendSMS', { phone, message, notificationId: notification.id });

    return notification.id;
  }

  /**
   * Create SMS notification for re-examination
   */
  async createSMSNotificationForReExamination(data: CreateNotificationForReExaminationDto) {
    let { message } = data;

    message = message.replace('{{date}}', moment(data.reExaminationDate).tz(TIMEZONE_VN).format('DD/MM/YYYY'));
    message = message.replace('{{contact}}', '19003147'); // HOTLINE constant

    const body = {
      platformId: data.platformId,
      receiverId: data.receiverId,
      receiverName: data.receiverName,
      receiverPhone: data.receiverPhone,
      receiverEmail: data.receiverEmail,
      message,
      templateId: data.templateId,
      senderType: NotificationSenderType.SYSTEM,
    };

    await this.createSMSNotificationBase(body);
  }

  /**
   * Send SMS message
   */
  async sendSMS(phone: string, message: string, notificationId: number) {
    try {
      const formattedPhone = formatPhoneNumberToSendSMS(phone);
      if (!formattedPhone) {
        throw new BaseException(Errors.NOTIFICATION.INVALID_PHONE_NUMBER);
      }
      const config = {
        params: {
          phone: formattedPhone,
          from: process.env.SMS_FROM,
          sms: message,
          u: process.env.SMS_USER,
          pwd: process.env.SMS_PASSWORD,
        },
      };
      this.loggerTerminal.debug(`Sending SMS to ${phone} with message: ${message}`);
      this.logger.info(`Sending SMS to ${phone} with message: ${message}`);
      const response = await axios.get(process.env.SMS_ENDPOINT, config);

      const isSuccess = typeof response.data === 'string' || Number(response.data) > 0;

      await this.notificationRepository.updateNotificationStatus(
        notificationId,
        isSuccess ? NotificationStatus.SENT : NotificationStatus.FAILED,
      );

      this.loggerTerminal.debug('response', response.data);
      this.logger.info(response.data);
    } catch (error) {
      this.loggerTerminal.error('Error sms', error);
      this.logger.error('Error sending SMS', { phone, notificationId, error });
      throw error;
    }
  }


  async addQueue(phone: string, message: string, notificationId: number) {
    // Add SMS to queue instead of sending directly
    await this.smsQueue.add('sendSMS', { phone, message, notificationId });
  }
}

