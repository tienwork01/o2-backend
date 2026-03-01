import InventoryPermission from './inventory-permission.enum';
import ReportPermission from './report-permission';
import VipConsultationPermission from './vip-consultation';
import VipTypePermission from './vip-type';
import ReportConsumablePermission from './report-consumable';
import ReportConsumableCostPermission from './report-consumable-cost';

export const ReportServicePermission = {
  ...VipConsultationPermission,
  ...VipTypePermission,
  ...ReportPermission,
  ...ReportConsumablePermission,
  ...ReportConsumableCostPermission,
  ...InventoryPermission,
};

export type ReportServicePermissionType =
  | VipConsultationPermission
  | VipTypePermission
  | ReportPermission
  | ReportConsumablePermission
  | ReportConsumableCostPermission
  | InventoryPermission;
