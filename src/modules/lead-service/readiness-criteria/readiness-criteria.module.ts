import { Module } from '@nestjs/common';
import { ReadinessCriteriaController } from './readiness-criteria.controller';
import { ReadinessCriteriasRepository } from './readiness-criteria.repository';
import { ReadinessCriteriaService } from './readiness-criteria.service';

@Module({
  controllers: [ReadinessCriteriaController],
  providers: [ReadinessCriteriasRepository, ReadinessCriteriaService],
  exports: [ReadinessCriteriasRepository, ReadinessCriteriaService],
})
export class ReadinessCriteriaModule { }