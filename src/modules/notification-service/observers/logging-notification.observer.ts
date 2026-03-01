import { Injectable, Logger } from '@nestjs/common';
import { logger } from '@n-utils';
import { INotificationObserver, NotificationEvent, NotificationStatusEvent } from './notification-observer.interface';

/**
 * Observer for logging notification events
 */
@Injectable()
export class LoggingNotificationObserver implements INotificationObserver {
  private readonly loggerTerminal = new Logger('NotificationObserver');

  private readonly logger = logger({
    infoFile: 'notification-info.log',
    errorFile: 'notification-error.log',
  });

  async onNotificationSent(event: NotificationEvent): Promise<void> {
    const logMessage = `Notification sent - Channel: ${event.channel}, PlatformId: ${event.platformId}, ReceiverId: ${event.receiverId || 'N/A'}, NotificationId: ${event.notificationId || 'N/A'}`;

    this.loggerTerminal.log(logMessage);
    this.logger.info(logMessage, { event });
  }

  async onNotificationFailed(event: NotificationEvent): Promise<void> {
    const logMessage = `Notification failed - Channel: ${event.channel}, PlatformId: ${event.platformId}, ReceiverId: ${event.receiverId || 'N/A'}, NotificationId: ${event.notificationId || 'N/A'}`;

    this.loggerTerminal.error(logMessage);
    this.logger.error(logMessage, { event });
  }

  async onNotificationStatusChanged(event: NotificationStatusEvent): Promise<void> {
    const logMessage = `Notification status changed - Channel: ${event.channel}, PlatformId: ${event.platformId}, NotificationId: ${event.notificationId || 'N/A'}, Status: ${event.oldStatus || 'N/A'} -> ${event.newStatus}`;

    this.loggerTerminal.log(logMessage);
    this.logger.info(logMessage, { event });
  }
}

