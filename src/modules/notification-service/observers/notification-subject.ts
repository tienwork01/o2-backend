import { Injectable } from '@nestjs/common';
import { INotificationObserver, NotificationEvent, NotificationStatusEvent } from './notification-observer.interface';

/**
 * Subject class for Observer pattern
 * Manages observers and notifies them of notification events
 */
@Injectable()
export class NotificationSubject {
  private observers: INotificationObserver[] = [];

  /**
   * Attach an observer to the subject
   */
  attach(observer: INotificationObserver): void {
    const isExist = this.observers.includes(observer);
    if (!isExist) {
      this.observers.push(observer);
    }
  }

  /**
   * Detach an observer from the subject
   */
  detach(observer: INotificationObserver): void {
    const observerIndex = this.observers.indexOf(observer);
    if (observerIndex > -1) {
      this.observers.splice(observerIndex, 1);
    }
  }

  /**
   * Notify all observers about a notification sent event
   */
  async notifyNotificationSent(event: NotificationEvent): Promise<void> {
    const promises = this.observers
      .filter((observer) => observer.onNotificationSent)
      .map((observer) => observer.onNotificationSent(event));

    await Promise.allSettled(promises);
  }

  /**
   * Notify all observers about a notification failed event
   */
  async notifyNotificationFailed(event: NotificationEvent): Promise<void> {
    const promises = this.observers
      .filter((observer) => observer.onNotificationFailed)
      .map((observer) => observer.onNotificationFailed(event));

    await Promise.allSettled(promises);
  }

  /**
   * Notify all observers about a notification status change event
   */
  async notifyStatusChanged(event: NotificationStatusEvent): Promise<void> {
    const promises = this.observers
      .filter((observer) => observer.onNotificationStatusChanged)
      .map((observer) => observer.onNotificationStatusChanged(event));

    await Promise.allSettled(promises);
  }
}

