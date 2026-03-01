/* eslint-disable import/no-cycle */
import { Module } from '@nestjs/common';
import { NotificationTemplateRepository } from './notification-template.repository';
import { NotificationTemplateService } from './notification-template.service';
import { NotificationTemplateController } from './notification-template.controller';

@Module({
  imports: [],
  providers: [NotificationTemplateRepository, NotificationTemplateService],
  controllers: [NotificationTemplateController],
  exports: [NotificationTemplateRepository, NotificationTemplateService],
})
export class NotificationTemplateModule { }
