import CommissionPermission from './commission-permission.enum';
import ConsumableTypesPermission from './consumable-types-permission.enum';
import LoyaltyPointPermission from './loyalty-point-permission.enum';
import PrescriptionProductPermission from './prescription-product-permission.enum';
import ProductCategoriesPermission from './product-category.enum';
import ProductConsumablesPermission from './product-consumables-permission.enum';
import ProductsPermission from './product-permission.enum';
import ProductPricesPermission from './product-price-permission.enum';
import SpecialConsumablesPermission from './special-consumables-permission.enum';
import VatPermission from './vat-permission.enum';

export const ProductServicePermission = {
  ...ProductsPermission,
  ...ProductCategoriesPermission,
  ...VatPermission,
  ...ProductPricesPermission,
  ...CommissionPermission,
  ...LoyaltyPointPermission,
  ...PrescriptionProductPermission,
  ...ProductConsumablesPermission,
  ...SpecialConsumablesPermission,
  ...ConsumableTypesPermission,
};

export type ProductServicePermissionType =
  | ProductsPermission
  | ProductCategoriesPermission
  | VatPermission
  | ProductPricesPermission
  | CommissionPermission
  | LoyaltyPointPermission
  | PrescriptionProductPermission
  | ProductConsumablesPermission
  | SpecialConsumablesPermission
  | ConsumableTypesPermission;
