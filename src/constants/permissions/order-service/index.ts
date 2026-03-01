import OrderPermission from './order-permission.enum';

export const OrderServicePermission = {
  ...OrderPermission,
};

export type OrderServicePermissionType =
  | OrderPermission;
