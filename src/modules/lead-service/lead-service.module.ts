import { Module } from '@nestjs/common';
import { CampaignModule } from './campaigns/campaign.module';
import { CategoryModule } from './categories/categories.module';
import { ChecklistModule } from './checklist/checklist.module';
import { EvaluationMetricModule } from './evaluation-metrics/evaluation-metric.module';
import { LeadTypeModule } from './lead-types/lead-type.module';
import { LeadModule } from './leads/leads.module';
import { LeadNoteModule } from './notes/lead-notes.module';
import { LesionModule } from './lesions/lesion.module';
import { AcneLocationModule } from './acne-locations/acne-location.module';
import { AcneLevelModule } from './acne-levels/acne-level.module';
import { AcneAssessmentModule } from './acne-assessments/acne-assessment.module';
import { StatusModule } from './statuses/status.module';
import { ReadinessCriteriaModule } from './readiness-criteria/readiness-criteria.module';
import { ReadinessLevelModule } from './readiness-levels/readiness-level.module';
import { ReadinessStageModule } from './readiness-stages/readiness-stage.module';
import { ReadinessAssessmentModule } from './readiness-assessments/readiness-assessment.module';

@Module({
  imports: [
    CategoryModule,
    StatusModule,
    ChecklistModule,
    EvaluationMetricModule,
    CampaignModule,
    LeadTypeModule,
    LeadModule,
    LeadNoteModule,
    AcneLocationModule,
    LesionModule,
    AcneLevelModule,
    AcneAssessmentModule,
    ReadinessCriteriaModule,
    ReadinessLevelModule,
    ReadinessStageModule,
    ReadinessAssessmentModule,
  ],
  providers: [],
  controllers: [],
  exports: [],
})
export class LeadServiceModule { }
