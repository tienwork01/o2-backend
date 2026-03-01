import { Module } from '@nestjs/common';
import { PrismaModule } from '@n-database/prisma/prisma.module';
import { AcneAssessmentController } from './acne-assessment.controller';
import { AcneAssessmentRepository } from './acne-assessment.repository';
import { AcneAssessmentService } from './acne-assessment.service';
import { AcneLocationModule } from '../acne-locations/acne-location.module';
import { LesionModule } from '../lesions/lesion.module';

@Module({
  imports: [
    PrismaModule,
    AcneLocationModule,
    LesionModule,
  ],
  controllers: [AcneAssessmentController],
  providers: [AcneAssessmentRepository, AcneAssessmentService],
  exports: [AcneAssessmentRepository, AcneAssessmentService],
})
export class AcneAssessmentModule { }
