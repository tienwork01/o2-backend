import NotificationPermission from './notification.enum';
import SMSPermission from './sms.enum';
import NotificationServiceNotificationTemplatePermission from './notification-template.enum';

export const NotificationServicePermission = {
  ...NotificationPermission,
  ...SMSPermission,
  ...NotificationServiceNotificationTemplatePermission,
};

export type NotificationServicePermissionType =
  | NotificationPermission
  | SMSPermission
  | NotificationServiceNotificationTemplatePermission;
