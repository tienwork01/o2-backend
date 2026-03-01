import { Module } from '@nestjs/common';
import { PrismaModule } from '@n-database/prisma/prisma.module';
import { ReadinessAssessmentController } from './readiness-assessment.controller';
import { ReadinessAssessmentRepository } from './readiness-assessment.repository';
import { ReadinessAssessmentService } from './readiness-assessment.service';
import { ReadinessCriteriaModule } from '../readiness-criteria/readiness-criteria.module';
import { ReadinessLevelModule } from '../readiness-levels/readiness-level.module';

@Module({
  imports: [
    PrismaModule,
    ReadinessCriteriaModule,
    ReadinessLevelModule,
  ],
  controllers: [ReadinessAssessmentController],
  providers: [ReadinessAssessmentRepository, ReadinessAssessmentService],
  exports: [ReadinessAssessmentRepository, ReadinessAssessmentService],
})
export class ReadinessAssessmentModule { }