import { Module } from '@nestjs/common';
import { NotificationPreferenceRepository } from './notification-preference.repository';

@Module({
  imports: [],
  providers: [NotificationPreferenceRepository],
  exports: [NotificationPreferenceRepository],
})
export class NotificationPreferenceModule { }
