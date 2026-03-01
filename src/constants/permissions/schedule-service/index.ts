import WorkSchedulesPermission from './work-schedules-permission.enum';
import WorkShiftsPermission from './work-shifts-permission.enum';
import AppointmentsPermission from './appointments-permission.enum';
import SettingsPermission from './settings-permission.enum';
import ProductServiceSettingsPermission from './product-service-settings-permission.enum';
import SlotSettingsPermission from './slot-settings-permission.enum';

export const ScheduleServicePermission = {
  ...WorkSchedulesPermission,
  ...WorkShiftsPermission,
  ...AppointmentsPermission,
  ...SettingsPermission,
  ...ProductServiceSettingsPermission,
  ...SlotSettingsPermission,
};

export type ScheduleServicePermissionType =
  | WorkSchedulesPermission
  | WorkShiftsPermission
  | AppointmentsPermission
  | SettingsPermission
  | ProductServiceSettingsPermission
  | SlotSettingsPermission;
