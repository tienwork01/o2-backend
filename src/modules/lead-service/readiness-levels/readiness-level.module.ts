import { Module } from '@nestjs/common';
import { ReadinessLevelController } from './readiness-level.controller';
import { ReadinessLevelsRepository } from './readiness-level.repository';
import { ReadinessLevelService } from './readiness-level.service';

@Module({
  controllers: [ReadinessLevelController],
  providers: [ReadinessLevelsRepository, ReadinessLevelService],
  exports: [ReadinessLevelsRepository, ReadinessLevelService],
})
export class ReadinessLevelModule { }
