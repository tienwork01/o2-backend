import AssignedTitlePermission from './assigned-title-permission.enum';
import CallResultPermission from './call-result-permission.enum';
import CallTaskPermission from './call-task-permission.enum';
import CallLogPermission from './call-log-permission.enum';
import CallNotePermission from './call-note-permission.enum';

export const CallServicePermission = {
  ...CallResultPermission,
  ...AssignedTitlePermission,
  ...CallTaskPermission,
  ...CallLogPermission,
  ...CallNotePermission,
};

export type CallServicePermissionType =
  | CallResultPermission
  | AssignedTitlePermission
  | CallTaskPermission
  | CallLogPermission
  | CallNotePermission;
