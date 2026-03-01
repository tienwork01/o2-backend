// Observer interface for notification events
export interface INotificationObserver {
  /**
   * Called when a notification is sent successfully
   */
  onNotificationSent?(event: NotificationEvent): Promise<void> | void;

  /**
   * Called when a notification fails to send
   */
  onNotificationFailed?(event: NotificationEvent): Promise<void> | void;

  /**
   * Called when a notification status changes
   */
  onNotificationStatusChanged?(event: NotificationStatusEvent): Promise<void> | void;
}

// Event data for notification events
export interface NotificationEvent {
  platformId: number;
  channel: string;
  receiverId?: number;
  receiverPhone?: string;
  receiverEmail?: string;
  message?: string;
  notificationId?: number;
  timestamp: Date;
}

// Event data for notification status changes
export interface NotificationStatusEvent extends NotificationEvent {
  oldStatus?: string;
  newStatus: string;
}

