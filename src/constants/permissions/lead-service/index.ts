import LeadServiceCampaignPermission from './lead-service-campaign-permission.enum';
import LeadServiceChecklistPermission from './lead-service-checklist-permission.enum';
import LeadServiceEvaluationMetricPermission from './lead-service-evaluation-metric-permission.enum';
import LeadServiceLeadTypePermission from './lead-service-lead-type-permission.enum';
import LeadServiceLesionPermission from './lead-service-lesion-permission.enum';
import LeadServiceAcneLocationPermission from './lead-service-acne-location-permission.enum';
import LeadServiceAcneLevelPermission from './lead-service-acne-level-permission.enum';
import LeadServiceAcneAssessmentPermission from './lead-service-acne-assessment-permission.enum';
import LeadPermission from './lead-permission.enum';
import LeadServiceNotePermission from './lead-service-note-permission.enum';
import LeadServiceReadinessCriteriaPermission from './lead-service-readiness-criteria-permission.enum';
import LeadServiceReadinessLevelPermission from './lead-service-readiness-level-permission.enum';
import LeadServiceReadinessStagePermission from './lead-service-readiness-stage-permission.enum';
import LeadServiceReadinessAssessmentPermission from './lead-service-readiness-assessment-permission.enum';

export const LeadServicePermission = {
  ...LeadServiceChecklistPermission,
  ...LeadServiceEvaluationMetricPermission,
  ...LeadServiceLeadTypePermission,
  ...LeadServiceCampaignPermission,
  ...LeadServiceAcneLocationPermission,
  ...LeadServiceLesionPermission,
  ...LeadServiceAcneLevelPermission,
  ...LeadServiceAcneAssessmentPermission,
  ...LeadPermission,
  ...LeadServiceNotePermission,
  ...LeadServiceReadinessCriteriaPermission,
  ...LeadServiceReadinessLevelPermission,
  ...LeadServiceReadinessStagePermission,
  ...LeadServiceReadinessAssessmentPermission,
};

export type LeadServicePermissionType =
  | LeadServiceChecklistPermission
  | LeadServiceEvaluationMetricPermission
  | LeadServiceLeadTypePermission
  | LeadServiceCampaignPermission
  | LeadServiceAcneLocationPermission
  | LeadServiceLesionPermission
  | LeadServiceAcneLevelPermission
  | LeadServiceAcneAssessmentPermission
  | LeadPermission
  | LeadServiceNotePermission
  | LeadServiceReadinessCriteriaPermission
  | LeadServiceReadinessLevelPermission
  | LeadServiceReadinessStagePermission
  | LeadServiceReadinessAssessmentPermission;
