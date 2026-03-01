import {
  Inject, Injectable, Logger, OnModuleInit,
} from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  NotificationSenderType, NotificationStatus,
  Prisma
} from '@prisma/client';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';

import {
  COMMON_CONSTANT,
  Errors,
  NOTIFICATIONS,
  TITLES
} from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { GetVisitByIdRequest, GetVisitByIdResponse } from '@n-protos/gen/src/protos/clinic-services_pb';
import {
  FindCustomersByIdsRequest, FindCustomersByIdsResponse, UpdateCustomerAppointmentDeliveryMethodRequest,
} from '@n-protos/gen/src/protos/customer-services_pb';
import { logger, makePaginationResponse } from '@n-utils';
import { NotificationTemplateRepository } from '../notification-templates/notification-template.repository';
import { SmsService } from '../sms/sms.service';
import { ZaloService } from '../zalo/zalo.service';
import {
  CreateAppointmentNotificationDto,
  CreateNotificationBaseDto, CreateNotificationDto, CreateNotificationForReExaminationDto,
  NotificationMethod,
  type CreateNotificationForOTPRequestDto
} from './dto/create-notification-dto';
import { FilterNotificationDto, FilterNotificationDtoV2 } from './dto/filter-notification.dto';
import { NotificationRepository } from './notification.repository';

@Injectable()
export class NotificationService implements OnModuleInit {
  private customerGrpcClient;

  private clinicGrpcClient;

  private readonly loggerTerminal = new Logger('NotificationService');

  private readonly logger = logger({
    infoFile: 'notification-info.log',
    errorFile: 'notification-error.log',
  });

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly notificationTemplateRepository: NotificationTemplateRepository,
    private readonly zaloService: ZaloService,
    private readonly smsService: SmsService,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    private readonly prismaService: PrismaService,
  ) { }

  onModuleInit() {
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
    this.clinicGrpcClient = this.clinicGrpc.getService('ClinicServices');
  }

  public async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string; }) {
    // Delegate to SmsService
    await this.smsService.sendOtpToCustomer(platformId, otpCode, data);
  }

  async findByReferenceCode(platformId: number, referenceCode: string) {
    return this.notificationRepository.findByReferenceCode(platformId, referenceCode);
  }

  async createSMSNotification(creatorUser: GetUserDto, data: CreateNotificationDto | CreateNotificationForOTPRequestDto) {
    const { type } = data;

    // Handle REVIEW case which needs clinicGrpcClient
    if (type === 'REVIEW') {
      const dataNotification = data as CreateNotificationDto;
      const getVisitByIdBody = new GetVisitByIdRequest({
        platformId: creatorUser.platformId,
        id: dataNotification.visitId,
      });
      const getVisitById = this.clinicGrpcClient.getVisitById(getVisitByIdBody);
      const getVisitByIdResponse = new GetVisitByIdResponse(await firstValueFrom(getVisitById));

      const link = await this.createReviewLink(getVisitByIdResponse.pin);
      const template = await this.notificationTemplateRepository.findOne(creatorUser.platformId, NOTIFICATIONS[type]);
      let messageContent = (data as CreateNotificationDto).message || template.message;
      messageContent = messageContent.replace('{{link}}', link);

      // Create notification record
      const phone = data.receiverPhone.slice(-10);
      const createData: Prisma.NotificationServiceNotificationUncheckedCreateInput = {
        platformId: creatorUser.platformId,
        referenceCode: (data as CreateNotificationDto).visitId?.toString(),
        receiverId: data.receiverId,
        receiverName: data.receiverName,
        receiverPhone: phone,
        templateId: template.id,
        message: messageContent,
        status: NotificationStatus.PENDING,
        senderType: NotificationSenderType.USER,
        senderId: creatorUser.id,
        senderTitleId: creatorUser.titleIds[0],
        senderName: creatorUser.name,
      };

      if (data.receiverEmail) createData.receiverEmail = data.receiverEmail;

      const notification = await this.notificationRepository.create(createData);

      // Use SmsService to send
      await this.smsService.addQueue(phone, messageContent, notification.id);

      return notification.id;
    }

    // Delegate other cases to SmsService
    return this.smsService.createSMSNotification(creatorUser, data);
  }

  async createSMSNotificationBase(data: CreateNotificationBaseDto) {
    // Delegate to SmsService
    return this.smsService.createSMSNotificationBase(data);
  }

  async createNotificationBase(data: CreateNotificationBaseDto) {
    const {
      receiverId, receiverName, receiverPhone, receiverEmail, message, referenceCode, templateId, senderType, platformId, senderId, senderName, appointmentId,
    } = data;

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
      appointmentId,
    };

    if (receiverEmail) createData.receiverEmail = receiverEmail;

    const notification = await this.notificationRepository.create(createData);

    return notification;
  }

  async createSMSNotificationForReExamination(data: CreateNotificationForReExaminationDto) {
    // Delegate to SmsService
    await this.smsService.createSMSNotificationForReExamination(data);
  }

  async createReviewLink(pin: string) {
    const link = `https://${process.env.FRONTEND_URL}/customer-review?pin=${pin}`;

    return link;
  }

  async findAll(platformId: number, filter: FilterNotificationDto) {
    const { page, pageSize, customerIds } = filter;

    if (!customerIds || !Array.isArray(customerIds) || customerIds.length === 0) {
      return makePaginationResponse([], page, pageSize, 0);
    }

    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const findCustomerByIdBody = new FindCustomersByIdsRequest({
      platformId,
      customerIds,
    });

    const findCustomerById = this.customerGrpcClient.findCustomersByIds(findCustomerByIdBody);

    const { customers } = new FindCustomersByIdsResponse(await firstValueFrom(findCustomerById));

    const newFilter = {
      ...filter,
      phones: customers.map((customer) => customer.phone),
    };

    const { count } = await this.notificationRepository.count(platformId, newFilter);

    const data = await this.notificationRepository.findList(platformId, newFilter, limit, offset);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async findAllV2(platformId: number, filter: FilterNotificationDtoV2) {
    const { page, pageSize } = filter;

    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    if (filter.startDate) {
      filter.startDate = moment(filter.startDate).startOf('day').toDate();
    }
    if (filter.endDate) {
      filter.endDate = moment(filter.endDate).endOf('day').toDate();
    }

    const { count } = await this.notificationRepository.countV2(platformId, filter);

    const data = await this.notificationRepository.findListV2(platformId, filter, limit, offset);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async createAppointmentNotification(creatorUser: GetUserDto, data: CreateAppointmentNotificationDto) {
    const body = {
      platformId: creatorUser.platformId,
      receiverId: data.receiverId,
      receiverName: data.receiverName,
      receiverPhone: data.receiverPhone,
      receiverEmail: data.receiverEmail,
      message: data.message,
      templateId: data.method === NotificationMethod.SMS ? NOTIFICATIONS.APPOINTMENT_SMS : NOTIFICATIONS.APPOINTMENT_ZALO,
      senderType: NotificationSenderType.USER,
      senderId: creatorUser.id,
      senderName: creatorUser.name,
      appointmentId: data.appointmentId,
      nurseId: data.nurseId,
    };

    const notification = await this.createNotificationBase(body);

    const updateCustomerAppointmentDeliveryMethodBody = new UpdateCustomerAppointmentDeliveryMethodRequest({
      platformId: creatorUser.platformId,
      customerId: data.receiverId,
      appointmentDeliveryMethod: data.method,
    });

    const updateCustomerAppointmentDeliveryMethod = this.customerGrpcClient.updateCustomerAppointmentDeliveryMethod(updateCustomerAppointmentDeliveryMethodBody);

    try {
      await firstValueFrom(updateCustomerAppointmentDeliveryMethod);
    } catch (error) {
      throw new BaseException(Errors.CUSTOMER.UPDATE_CUSTOMER_APPOINTMENT_DELIVERY_METHOD_FAILED);
    }

    if (data.method === NotificationMethod.SMS) {
      await this.smsService.addQueue(data.receiverPhone, data.message, notification.id);
    } else {
      // Get appointment data with participants to determine doctor and nurse
      const appointment = await this.prismaService.scheduleServiceAppointment.findFirst({
        where: {
          id: data.appointmentId,
          platformId: creatorUser.platformId,
        },
        include: {
          participants: {
            where: {
              isActive: true,
            },
            include: {
              title: true,
            },
          },
          categoryBranch: true,
          categoryProductService: true,
          shift: true,
        },
      });

      if (!appointment) {
        throw new BaseException(Errors.NOTIFICATION.APPOINTMENT_NOT_FOUND);
      }

      // Find doctor and nurse from participants
      const doctor = appointment.participants.find(
        (participant) => participant.title.name === TITLES.DOCTOR || participant.title.name === TITLES.DOCTOR_CHIEF,
      );
      const nurse = appointment.participants.find(
        (participant) => participant.title.name === TITLES.NURSE || participant.title.name === TITLES.NURSE_CHIEF,
      );

      // Format date and time from appointment data
      let formattedDate = '';
      let formattedTime = '';
      const { message } = data;

      if (appointment.date && appointment.shift?.start) {
        // Format date to dd/mm/yyyy (data already in VN timezone)
        formattedDate = moment(appointment.date).format('DD/MM/YYYY');
        // Format time to HH:mm, subtract 7 hours as requested
        formattedTime = moment(appointment.shift.start).format('HH:mm');
      } else {
        // Fallback: Parse message to extract date, time
        const timeMatch = message.match(/(\d{2}:\d{2})/); // Matches time (HH:MM)
        const dateMatch = message.match(/(\d{2}-\d{2}-\d{4})/); // Matches date (DD-MM-YYYY)

        formattedDate = dateMatch?.[1] ? dateMatch[1].replace(/-/g, '/') : '';
        formattedTime = timeMatch?.[1]
          ? moment(timeMatch[1], 'HH:mm').format('HH:mm')
          : '';
      }

      // Parse branch from message as fallback
      const branchMatch = message.match(/Phòng khám ([^,.]+)/i); // Matches "Phong kham X"

      const zaloBody = {
        notificationId: notification.id,
        phone: data.receiverPhone,
        date: formattedDate,
        time: formattedTime,
        branchName: branchMatch?.[1] ?? appointment.categoryBranch?.name ?? '',
        appointmentId: data.appointmentId,
        customerId: data.receiverId,
        customerName: data.receiverName,
        doctorName: doctor?.staffName ?? '',
        nurseName: nurse?.staffName ?? '',
        nurseId: data.nurseId,
        hasDoctor: !!doctor,
        hasNurse: !!nurse,
        service: appointment.categoryProductService?.name ?? '',
      };

      await this.zaloService.sendAppointmentToCustomer(zaloBody);
    }
  }

  async updateFailNotification(notificationId: number) {
    return this.notificationRepository.updateNotificationStatus(notificationId, NotificationStatus.FAILED);
  }

  async getLastNotificationChannelsByAppointmentIds(platformId: number, appointmentIds: number[]) {
    return this.notificationRepository.getLastNotificationChannelsByAppointmentIds(platformId, appointmentIds);
  }
}
