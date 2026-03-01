import { Injectable } from '@nestjs/common';
import { NotificationSenderType, NotificationStatus, Prisma } from '@prisma/client';
import { NotificationRepository } from '../notifications/notification.repository';
import { NotificationTemplateRepository } from '../notification-templates/notification-template.repository';
import { IEmployeeNotificationStrategy } from './notification-strategy.interface';

/**
 * Strategy for IN_APP channel - Employee/Staff notifications only
 */
@Injectable()
export class InAppNotificationStrategy implements IEmployeeNotificationStrategy {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly notificationTemplateRepository: NotificationTemplateRepository,
  ) { }

  getChannelName(): string {
    return 'IN_APP';
  }

  async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }): Promise<void> {
    // IN_APP channel is for employees only, not customers
    throw new Error('IN_APP channel is for employees only. Use MOBILE channel for customers.');
  }

  /**
   * Send notification to employee/staff
   */
  async sendToEmployee(
    platformId: number,
    employeeId: number,
    employeeName: string,
    message: string,
    templateId?: number,
    phone?: string,
  ): Promise<void> {
    // Create notification record for employee
    const createData: Prisma.NotificationServiceNotificationUncheckedCreateInput = {
      platformId,
      receiverId: employeeId,
      receiverName: employeeName,
      receiverPhone: phone || '', // Phone is required in schema, use empty string if not provided
      templateId: templateId || undefined,
      message,
      status: NotificationStatus.PENDING,
      senderType: NotificationSenderType.SYSTEM,
      senderId: 1,
      senderName: 'System Notification',
    };

    await this.notificationRepository.create(createData);
  }

  async sendSignatureWarning(platformId: number, date: string, data: { phone?: string; email?: string }): Promise<void> {
    // IN_APP channel can be used for employee signature warnings
    const messageContent = `Chữ ký số của bạn sẽ hết hạn vào ngày ${date}. Vui lòng cập nhật lại chữ ký số trong thời gian sớm nhất.`;

    // Try to find a template for signature warning
    const template = await this.notificationTemplateRepository.findOne(platformId, 1); // Using a default template ID

    // Create notification record for employee
    const createData: Prisma.NotificationServiceNotificationUncheckedCreateInput = {
      platformId,
      receiverId: 1, // Will be updated by caller with actual employee ID
      receiverName: 'Employee',
      receiverPhone: data.phone || '', // Phone is required in schema
      templateId: template?.id || 1,
      message: messageContent,
      status: NotificationStatus.PENDING,
      senderType: NotificationSenderType.SYSTEM,
      senderId: 1,
      senderName: 'Signature Warning System',
    };

    await this.notificationRepository.create(createData);
  }
}

