import ComplaintPermission from './complaint-permission.enum';
import MessagePermission from './message-permission.enum';
import InstructionPermission from './instruction-permission.enum';

export const ComplaintServicePermission = {
  ...ComplaintPermission,
  ...MessagePermission,
  ...InstructionPermission,
};

export type ComplaintServicePermissionType =
  | ComplaintPermission
  | MessagePermission
  | InstructionPermission;
