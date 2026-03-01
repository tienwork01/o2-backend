import { SmsReExaminationScheduler } from '@n-jobs/sms-re-examination.scheduler';
import { Module } from '@nestjs/common';
import { CategoryModule } from './categories/category.module';
import { EmailModule } from './email/email.module';
import { NotificationServiceGrpcController } from './notification-service-grpc.controller';
import { NotificationModule } from './notifications/notification.module';
import { NotificationTemplateModule } from './notification-templates/notification-template.module';
import { SenderService } from './sender.service';
import { ZaloModule } from './zalo/zalo.module';
import { SmsModule } from './sms/sms.module';
// Strategy implementations
import { SmsNotificationStrategy } from './strategies/sms-notification.strategy';
import { EmailNotificationStrategy } from './strategies/email-notification.strategy';
import { ZaloNotificationStrategy } from './strategies/zalo-notification.strategy';
import { MobileNotificationStrategy } from './strategies/mobile-notification.strategy';
import { InAppNotificationStrategy } from './strategies/in-app-notification.strategy';
// Observer pattern
import { NotificationSubject } from './observers/notification-subject';
import { LoggingNotificationObserver } from './observers/logging-notification.observer';
import { StatusUpdateNotificationObserver } from './observers/status-update-notification.observer';

@Module({
  imports: [
    CategoryModule,
    NotificationModule,
    NotificationTemplateModule,
    EmailModule,
    ZaloModule,
    SmsModule,
  ],
  providers: [
    ...(process.env.PROCESSOR_INSTANCE === 'true' ? [SmsReExaminationScheduler] : []),
    // Strategies
    SmsNotificationStrategy,
    EmailNotificationStrategy,
    ZaloNotificationStrategy,
    MobileNotificationStrategy,
    InAppNotificationStrategy,
    // Observer pattern
    NotificationSubject,
    LoggingNotificationObserver,
    StatusUpdateNotificationObserver,
    // Main service
    SenderService,
  ],
  controllers: [NotificationServiceGrpcController],
  exports: [SenderService],
})
export class NotificationServiceModule {
  constructor(
    private readonly notificationSubject: NotificationSubject,
    private readonly loggingObserver: LoggingNotificationObserver,
    private readonly statusUpdateObserver: StatusUpdateNotificationObserver,
  ) {
    // Attach observers to subject
    this.notificationSubject.attach(this.loggingObserver);
    this.notificationSubject.attach(this.statusUpdateObserver);
  }
}
