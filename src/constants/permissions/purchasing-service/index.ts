import PurchasingConfigurationPermission from './configuration-permission.enum';
import PurchasingPricePermission from './price-permission.enum';
import PurchasingOrderPermission from './purchasing-order-permission.enum';
import StockLimitPermission from './stock-limit-permission.enum';
import SupplierPermission from './supplier-permission.enum';

export const PurchasingServicePermission = {
  ...SupplierPermission,
  ...PurchasingPricePermission,
  ...PurchasingOrderPermission,
  ...PurchasingConfigurationPermission,
  ...StockLimitPermission,
};

export type PurchasingServicePermissionType =
  | SupplierPermission
  | PurchasingPricePermission
  | PurchasingOrderPermission
  | PurchasingConfigurationPermission
  | StockLimitPermission;
