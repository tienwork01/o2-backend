import { Injectable } from '@nestjs/common';
import { NOTIFICATIONS } from '@n-constants';
import { NotificationSenderType, NotificationStatus, Prisma } from '@prisma/client';
import { NotificationRepository } from '../notifications/notification.repository';
import { NotificationTemplateRepository } from '../notification-templates/notification-template.repository';
import { INotificationStrategy } from './notification-strategy.interface';

/**
 * Strategy for MOBILE channel - Customer notifications only
 */
@Injectable()
export class MobileNotificationStrategy implements INotificationStrategy {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly notificationTemplateRepository: NotificationTemplateRepository,
  ) { }

  getChannelName(): string {
    return 'MOBILE';
  }

  async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }): Promise<void> {
    const { phone } = data;
    if (!phone) {
      throw new Error('Phone number is required for MOBILE notification');
    }

    // Get OTP template for MOBILE channel
    const template = await this.notificationTemplateRepository.findOne(platformId, NOTIFICATIONS.OTP);
    if (!template) {
      throw new Error('OTP template not found');
    }

    // Replace OTP code in message
    const messageContent = template.message.replace('{{otp}}', otpCode);

    // Create notification record for customer
    const createData: Prisma.NotificationServiceNotificationUncheckedCreateInput = {
      platformId,
      receiverId: 1, // Will be updated by caller if needed
      receiverName: 'Customer',
      receiverPhone: phone,
      templateId: template.id,
      message: messageContent,
      status: NotificationStatus.PENDING,
      senderType: NotificationSenderType.SYSTEM,
      senderId: 1,
      senderName: 'Send OTP to Customer',
    };

    await this.notificationRepository.create(createData);
  }

  async sendSignatureWarning(platformId: number, date: string, data: { phone?: string; email?: string }): Promise<void> {
    const { phone } = data;
    if (!phone) {
      throw new Error('Phone number is required for MOBILE notification');
    }

    // For signature warning, try to find a template or use a default message
    const messageContent = `Chữ ký số của bạn sẽ hết hạn vào ngày ${date}. Vui lòng cập nhật lại chữ ký số trong thời gian sớm nhất.`;

    // Try to find a template for signature warning
    const template = await this.notificationTemplateRepository.findOne(platformId, 1); // Using a default template ID

    // Create notification record for customer
    const createData: Prisma.NotificationServiceNotificationUncheckedCreateInput = {
      platformId,
      receiverId: 1, // Will be updated by caller if needed
      receiverName: 'Customer',
      receiverPhone: phone,
      templateId: template?.id || 1, // Use template ID if found, otherwise use default
      message: messageContent,
      status: NotificationStatus.PENDING,
      senderType: NotificationSenderType.SYSTEM,
      senderId: 1,
      senderName: 'Signature Warning System',
    };

    await this.notificationRepository.create(createData);
  }
}

