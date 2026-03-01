import BarcodeStocksPermission from './barcode-stocks-permission.enum';
import BarcodesPermission from './barcodes-permission.enum';
import ExportRequestsPermission from './export-requests-permission.enum';
import ExportTransactionsPermission from './export-transactions-permission.enum';
import ImportRequestsPermission from './import-requests-permission.enum';
import ImportTransactionsPermission from './import-transactions-permission.enum';
import ProductStocksPermission from './product-stocks-permission.enum';
import WarehouseTransfersPermission from './warehouse-transfers-permission.enum';
import ZoneTransfersPermission from './zone-transfers-permission.enum';

export const WarehouseServicePermission = {
  ...BarcodesPermission,
  ...BarcodeStocksPermission,
  ...ProductStocksPermission,
  ...ExportRequestsPermission,
  ...ExportTransactionsPermission,
  ...ImportRequestsPermission,
  ...ImportTransactionsPermission,
  ...WarehouseTransfersPermission,
  ...ZoneTransfersPermission,
};

export type WarehouseServicePermissionType =
  | BarcodesPermission
  | BarcodeStocksPermission
  | ProductStocksPermission
  | ExportRequestsPermission
  | ExportTransactionsPermission
  | ImportRequestsPermission
  | ImportTransactionsPermission
  | WarehouseTransfersPermission
  | ZoneTransfersPermission;
