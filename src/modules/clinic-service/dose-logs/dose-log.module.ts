import { Module } from '@nestjs/common';
import { DoseLogController } from './dose-log.controller';
import { DoseLogRepository } from './dose-log.repository';
import { DoseLogService } from './dose-log.service';

@Module({
  imports: [],
  controllers: [DoseLogController],
  providers: [DoseLogService, DoseLogRepository],
  exports: [DoseLogService, DoseLogRepository],
})

export class DoseLogModule { }
