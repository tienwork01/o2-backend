/* eslint-disable import/no-cycle */
import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { NotificationTemplateModule } from '../notification-templates/notification-template.module';
import { ZaloModule } from '../zalo/zalo.module';
import { SmsModule } from '../sms/sms.module';
import { NotificationController } from './notification.controller';
import { NotificationRepository } from './notification.repository';
import { NotificationService } from './notification.service';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [
    NotificationTemplateModule,
    forwardRef(() => ZaloModule),
    forwardRef(() => SmsModule),
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
        inject: [],
      },
    ]),
  ],
  providers: [
    NotificationService,
    NotificationRepository,
  ],
  controllers: [NotificationController],
  exports: [NotificationService, NotificationRepository],
})
export class NotificationModule { }
