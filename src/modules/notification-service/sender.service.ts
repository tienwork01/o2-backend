import { Errors, NOTIFICATION_METHOD, NotificationMethod } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Injectable } from '@nestjs/common';
import { NotificationStatus, OtpDeliveryMethod } from '@prisma/client';
import { EmailNotificationStrategy } from './strategies/email-notification.strategy';
import { InAppNotificationStrategy } from './strategies/in-app-notification.strategy';
import { MobileNotificationStrategy } from './strategies/mobile-notification.strategy';
import { INotificationStrategy } from './strategies/notification-strategy.interface';
import { SmsNotificationStrategy } from './strategies/sms-notification.strategy';
import { ZaloNotificationStrategy } from './strategies/zalo-notification.strategy';
import { NotificationEvent, NotificationStatusEvent } from './observers/notification-observer.interface';
import { NotificationSubject } from './observers/notification-subject';

@Injectable()
export class SenderService {
  private readonly senderStrategies: Map<string, INotificationStrategy> = new Map();

  constructor(
    private readonly smsStrategy: SmsNotificationStrategy,
    private readonly emailStrategy: EmailNotificationStrategy,
    private readonly zaloStrategy: ZaloNotificationStrategy,
    private readonly mobileStrategy: MobileNotificationStrategy,
    private readonly inAppStrategy: InAppNotificationStrategy,
    private readonly notificationSubject: NotificationSubject,
  ) {
    // Register strategies
    // Channels for both customers and employees
    this.senderStrategies.set(NOTIFICATION_METHOD.SMS, this.smsStrategy);
    this.senderStrategies.set(NOTIFICATION_METHOD.EMAIL, this.emailStrategy);
    this.senderStrategies.set(NOTIFICATION_METHOD.ZALO, this.zaloStrategy);
    // Channel for customers only
    this.senderStrategies.set(NOTIFICATION_METHOD.MOBILE, this.mobileStrategy);
    // Channel for employees only
    this.senderStrategies.set(NOTIFICATION_METHOD.IN_APP, this.inAppStrategy);
  }

  async sendOtpToCustomer(platformId: number, otpCode: string, data: {
    phone: string;
    email?: string;
    otpDeliveryMethod: NotificationMethod;
  }) {
    const { phone, email, otpDeliveryMethod } = data;

    const senderStrategy = this.senderStrategies.get(otpDeliveryMethod);
    if (!senderStrategy) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.OTP_DELIVERY_METHOD_REQUIRED);
    }

    const channelName = senderStrategy.getChannelName();
    const event: NotificationEvent = {
      platformId,
      channel: channelName,
      receiverPhone: phone,
      receiverEmail: email,
      timestamp: new Date(),
    };

    try {
      await senderStrategy.sendOtpToCustomer(platformId, otpCode, { phone, email });

      event.message = `OTP sent via ${channelName}`;
      await this.notificationSubject.notifyNotificationSent(event);
    } catch (error) {
      event.message = `Failed to send OTP via ${channelName}: ${error.message}`;
      await this.notificationSubject.notifyNotificationFailed(event);
      throw error;
    }
  }

  async sendSignatureWarning(platformId: number, date: string, data: {
    phone?: string;
    email?: string;
    otpDeliveryMethod: NotificationMethod;
  }) {
    const { phone, email, otpDeliveryMethod } = data;

    if (otpDeliveryMethod === NOTIFICATION_METHOD.SMS) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.DELIVERY_METHOD_NOT_SUPPORTED);
    }

    const senderStrategy = this.senderStrategies.get(otpDeliveryMethod);
    if (!senderStrategy) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.OTP_DELIVERY_METHOD_REQUIRED);
    }

    if (!senderStrategy.sendSignatureWarning) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.DELIVERY_METHOD_NOT_SUPPORTED);
    }

    const channelName = senderStrategy.getChannelName();
    const event: NotificationEvent = {
      platformId,
      channel: channelName,
      receiverPhone: phone,
      receiverEmail: email,
      timestamp: new Date(),
    };

    try {
      await senderStrategy.sendSignatureWarning(platformId, date, { phone, email });

      event.message = `Signature warning sent via ${channelName}`;
      await this.notificationSubject.notifyNotificationSent(event);
    } catch (error) {
      event.message = `Failed to send signature warning via ${channelName}: ${error.message}`;
      await this.notificationSubject.notifyNotificationFailed(event);
      throw error;
    }
  }

  /**
   * Send notification to employee/staff via IN_APP channel
   */
  async sendToEmployee(
    platformId: number,
    employeeId: number,
    employeeName: string,
    message: string,
    options?: {
      templateId?: number;
      phone?: string;
      channel?: NotificationMethod;
    },
  ): Promise<void> {
    const channel = options?.channel || NOTIFICATION_METHOD.IN_APP;

    // IN_APP is the default channel for employees
    if (channel === NOTIFICATION_METHOD.IN_APP) {
      if ('sendToEmployee' in this.inAppStrategy && this.inAppStrategy.sendToEmployee) {
        await this.inAppStrategy.sendToEmployee(
          platformId,
          employeeId,
          employeeName,
          message,
          options?.templateId,
          options?.phone,
        );

        const event: NotificationEvent = {
          platformId,
          channel: NOTIFICATION_METHOD.IN_APP,
          receiverId: employeeId,
          timestamp: new Date(),
          message: `Notification sent to employee via IN_APP`,
        };
        await this.notificationSubject.notifyNotificationSent(event);
        return;
      }
    }

    // For other channels (EMAIL, SMS, ZALO), use the respective strategies
    const senderStrategy = this.senderStrategies.get(channel);
    if (!senderStrategy) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.OTP_DELIVERY_METHOD_REQUIRED);
    }

    // For other channels, we might need to extend the interface
    // For now, throw an error if trying to use non-IN_APP channel
    if (channel !== NOTIFICATION_METHOD.IN_APP) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.DELIVERY_METHOD_NOT_SUPPORTED);
    }
  }

  /**
   * Update notification status and notify observers
   */
  async updateNotificationStatus(
    notificationId: number,
    platformId: number,
    oldStatus: NotificationStatus,
    newStatus: NotificationStatus,
    channel: NotificationMethod,
  ): Promise<void> {
    const event: NotificationStatusEvent = {
      platformId,
      channel,
      notificationId,
      oldStatus,
      newStatus,
      timestamp: new Date(),
    };

    await this.notificationSubject.notifyStatusChanged(event);
  }
}
