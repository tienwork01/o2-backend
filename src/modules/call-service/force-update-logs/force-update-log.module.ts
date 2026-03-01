import { Module } from '@nestjs/common';
import { ForceUpdateLogRepository } from './force-update-log.repository';

@Module({
  imports: [],
  providers: [ForceUpdateLogRepository],
  exports: [ForceUpdateLogRepository],
})
export class ForceUpdateLogModule { }
