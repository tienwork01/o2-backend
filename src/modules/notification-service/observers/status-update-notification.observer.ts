import { Injectable } from '@nestjs/common';
import { NotificationStatus } from '@prisma/client';
import { NotificationRepository } from '../notifications/notification.repository';
import { INotificationObserver, NotificationEvent, NotificationStatusEvent } from './notification-observer.interface';

/**
 * Observer for updating notification status in database
 */
@Injectable()
export class StatusUpdateNotificationObserver implements INotificationObserver {
  constructor(
    private readonly notificationRepository: NotificationRepository,
  ) { }

  async onNotificationSent(event: NotificationEvent): Promise<void> {
    if (event.notificationId) {
      await this.notificationRepository.updateNotificationStatus(
        event.notificationId,
        NotificationStatus.SENT,
      );
    }
  }

  async onNotificationFailed(event: NotificationEvent): Promise<void> {
    if (event.notificationId) {
      await this.notificationRepository.updateNotificationStatus(
        event.notificationId,
        NotificationStatus.FAILED,
      );
    }
  }

  async onNotificationStatusChanged(event: NotificationStatusEvent): Promise<void> {
    if (event.notificationId && event.newStatus) {
      await this.notificationRepository.updateNotificationStatus(
        event.notificationId,
        event.newStatus as NotificationStatus,
      );
    }
  }
}

