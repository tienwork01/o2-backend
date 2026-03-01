import ElectronicInvoicePermission from './electronic-invoice-permission.enum';
import IntegratedDiseasesPermission from './integrated-diseases-permission.enum';
import IntegratedPrescriptionPermission from './integrated-prescription-permission.enum';
import InvoiceProductPermission from './invoice-product-permission.enum';

export const IntegrationServicePermission = {
  ...IntegratedPrescriptionPermission,
  ...IntegratedDiseasesPermission,
  ...ElectronicInvoicePermission,
  ...InvoiceProductPermission,
};

export type IntegrationServicePermissionType =
  | IntegratedPrescriptionPermission
  | IntegratedDiseasesPermission
  | ElectronicInvoicePermission
  | InvoiceProductPermission;
