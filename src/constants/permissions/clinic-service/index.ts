import CheckupCountPermission from './checkup-count-permission.enum';
import QueuePermission from './queue-permission.enum';
import QueueTypePermission from './queue-type-permission.enum';
import QueueStaffPermission from './queue-staff-permission.enum';
import VisitsPermission from './visit-permission.enum';
import PrescriptionPermission from './prescription-permission.enum';
import ServiceWalletPermission from './service-wallet-permission.enum';
import ServiceUsagePermission from './service-usage-permission.enum';
import ReviewPermission from './review-permission.enum';
import TreatmentDosePermission from './streatment-dose-permission.enum';

export const VisitServicePermission = {
  ...VisitsPermission,
  ...QueueTypePermission,
  ...QueuePermission,
  ...CheckupCountPermission,
  ...QueueStaffPermission,
  ...PrescriptionPermission,
  ...ServiceWalletPermission,
  ...ServiceUsagePermission,
  ...ReviewPermission,
  ...TreatmentDosePermission,
};

export type VisitServicePermissionType =
  | VisitsPermission
  | QueueTypePermission
  | QueueStaffPermission
  | QueuePermission
  | CheckupCountPermission
  | PrescriptionPermission
  | ServiceWalletPermission
  | ServiceUsagePermission
  | ReviewPermission
  | TreatmentDosePermission;
