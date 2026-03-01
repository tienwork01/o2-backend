export class ImportWarehouseTransferItemDto {
  productSku: string;

  productName?: string;

  quantity: number;

  rowIndex: number;
}

export class ImportWarehouseTransferDto {
  exportWarehouseId: number;

  importWarehouseId: number;

  note?: string;

  items: ImportWarehouseTransferItemDto[];
}

export interface WarehouseTransferErrorData {
  productSku: string;
  productName?: string;
  exportWarehouseId: string;
  importWarehouseId: string;
  quantity: number;
  errorMessage: string;
}

export interface WarehouseTransferSuccessData {
  id: number;
  code: string;
  exportWarehouseId: number;
  exportWarehouseName: string;
  importWarehouseId: number;
  importWarehouseName: string;
  totalProducts: number;
  totalQuantities: number;
}
