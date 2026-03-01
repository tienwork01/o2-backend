import FormPermission from './form-permission.enum';
import DoctorAdvicePermission from './doctor-advice.enum';

export const FormServicePermission = {
  ...FormPermission,
  ...DoctorAdvicePermission,
};

export type FormServicePermissionType =
  | FormPermission
  | DoctorAdvicePermission;
