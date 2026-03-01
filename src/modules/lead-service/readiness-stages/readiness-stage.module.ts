import { Module } from '@nestjs/common';
import { ReadinessStageController } from './readiness-stage.controller';
import { ReadinessStagesRepository } from './readiness-stage.repository';
import { ReadinessStageService } from './readiness-stage.service';

@Module({
  controllers: [ReadinessStageController],
  providers: [ReadinessStagesRepository, ReadinessStageService],
  exports: [ReadinessStagesRepository, ReadinessStageService],
})
export class ReadinessStageModule { }