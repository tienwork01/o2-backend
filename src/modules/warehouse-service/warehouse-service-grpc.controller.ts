import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { GetUserDto } from '@n-dtos';
import { FilterExportTransactionsDto } from './export-transactions/dtos/filter-export-transactions.dto';
import { ExportRequestsService } from './export-requests/export-requests.service';
import { CreateExportRequestDto } from './export-requests/dtos/create-export-request.dto';
import { ImportRequestService } from './import-requests/import-request.service';
import { CreateImportRequestDto } from './import-requests/dto/create-import-request.dto';
import { ProductStockService } from './product-stocks/product-stocks.service';
import { BarcodeStockService } from './barcode-stocks/barcode-stock.service';
import { CreateExportTransactionDto } from './export-transactions/dtos/create-export-transaction.dto';
import { ExportTransactionsService } from './export-transactions/export-transactions.service';
import { ImportTransactionService } from './import-transactions/import-transaction.service';
import { CreateImportTransactionDto } from './import-transactions/dto/create-import-transaction.dto';
import { CreateExportRequestWithExportTransactionDto } from './export-requests/dtos/create-export-request-with-export-transaction.dto';
import { CreateImportRequestWithImportTransactionDto } from './import-requests/dto/create-import-request-with-import-transaction.dto';
import { BarcodesService } from './barcodes/barcodes.service';
import { FilterImportTransactionDto } from './import-transactions/dto/filter-import-transaction.dto';

@Controller()
export class WarehouseServiceGrpcController {
  constructor(
    private readonly exportRequestsService: ExportRequestsService,
    private readonly exportTransactionsService: ExportTransactionsService,
    private readonly importRequestService: ImportRequestService,
    private readonly importTransactionService: ImportTransactionService,
    private readonly productStocksService: ProductStockService,
    private readonly barcodeStockService: BarcodeStockService,
    private readonly barcodeService: BarcodesService,
  ) { }

  @GrpcMethod('WarehouseServices', 'createExportRequest')
  async createExportRequest(data: {
    creatorUser: GetUserDto;
    body: CreateExportRequestDto;
  }) {
    const result = await this.exportRequestsService.create(data.creatorUser, data.body);
    return {
      createdExportRequestId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'cancelExportRequest')
  async cancelExportRequest(data: {
    platformId: number;
    referenceCode: string;
  }) {
    const result = await this.exportRequestsService.cancelByReferenceCode(data.platformId, data.referenceCode);
    return {
      canceledExportRequestId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'deleteExportRequestById')
  async deleteExportRequestById(data: {
    platformId: number;
    exportRequestId: number;
  }) {
    const result = await this.exportRequestsService.deleteById(data.platformId, data.exportRequestId);
    return {
      deletedExportRequestId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'createImportRequest')
  async createImportRequest(data: {
    creatorUser: GetUserDto;
    body: CreateImportRequestDto;
  }) {
    const result = await this.importRequestService.create(data.creatorUser, data.body);

    return {
      createdImportRequestId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'cancelImportRequest')
  async cancelImportRequest(data: {
    platformId: number;
    referenceCode: string;
  }) {
    const result = await this.importRequestService.cancelByReferenceCode(data.platformId, data.referenceCode);
    return {
      canceledImportRequestId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'deleteImportRequestById')
  async deleteImportRequestById(data: {
    platformId: number;
    importRequestId: number;
  }) {
    const result = await this.importRequestService.deleteById(data.platformId, data.importRequestId);
    return {
      deletedImportRequestId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'checkAvailableQuantity')
  async checkAvailableQuantityGrpc(data: {
    platformId: number,
    warehouseId: number,
    items: {
      productId: number;
      requestedQuantity: number
    }[]
  }) {
    const result = await this.productStocksService.checkAvailableQuantity(data.platformId, data.warehouseId, data.items);
    return { isAvailable: result };
  }

  @GrpcMethod('WarehouseServices', 'validateBarcodeStocks')
  async validateBarcodeStocks(data: {
    platformId: number;
    warehouseId: number;
    stockZoneId: number;
    barcodeIds: number[];
  }) {
    const result = await this.barcodeStockService.validateBarcodeStocks(data.platformId, data.warehouseId, data.stockZoneId, data.barcodeIds);
    return {
      isValid: result,
    };
  }

  @GrpcMethod('WarehouseServices', 'validateBarcodeStocksWithQuantities')
  async validateBarcodeStocksWithQuantities(data: {
    platformId: number;
    warehouseId: number;
    stockZoneId: number;
    items: {
      barcodeId: number;
      quantity: number;
    }[];
  }) {
    const result = await this.barcodeStockService.validateBarcodeStocksWithQuantities(data.platformId, data.warehouseId, data.stockZoneId, data.items);
    return {
      isValid: result,
    };
  }

  @GrpcMethod('WarehouseServices', 'createExportTransaction')
  async createExportTransaction(data: {
    creatorUser: GetUserDto;
    body: CreateExportTransactionDto;
  }) {
    const result = await this.exportTransactionsService.createExportTransaction(data.creatorUser, data.body);
    return {
      createdExportTransactionId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'deleteExportTransactionById')
  async deleteExportTransactionById(data: {
    platformId: number;
    exportTransactionId: number;
  }) {
    const result = await this.exportTransactionsService.deleteExportTransactionById(data.platformId, data.exportTransactionId);
    return {
      deletedExportTransactionId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'createImportTransaction')
  async createImportTransaction(data: {
    creatorUser: GetUserDto;
    body: CreateImportTransactionDto;
  }) {
    const result = await this.importTransactionService.create(data.creatorUser, data.body);
    return {
      createdImportTransactionId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'deleteImportTransactionById')
  async deleteImportTransactionById(data: {
    platformId: number;
    importTransactionId: number;
  }) {
    const result = await this.importTransactionService.deleteImportTransactionById(data.platformId, data.importTransactionId);
    return {
      deletedImportTransactionId: result.id,
    };
  }

  @GrpcMethod('WarehouseServices', 'createExportRequestWithExportTransaction')
  async createExportRequestWithExportTransaction(data: {
    creatorUser: GetUserDto;
    body: CreateExportRequestWithExportTransactionDto;
  }) {
    const result = await this.exportRequestsService.createExportRequestWithExportTransaction(data.creatorUser, data.body);
    return {
      createdExportRequestId: result.createdExportRequestId,
      createdExportTransactionId: result.createdExportTransactionId,
    };
  }

  @GrpcMethod('WarehouseServices', 'createImportRequestWithImportTransaction')
  async createImportRequestWithImportTransaction(data: {
    creatorUser: GetUserDto;
    body: CreateImportRequestWithImportTransactionDto;
  }) {
    const result = await this.importRequestService.createImportRequestWithImportTransaction(data.creatorUser, data.body);
    return {
      createdImportRequestId: result.createdImportRequestId,
      createdImportTransactionId: result.createdImportTransactionId,
    };
  }

  @GrpcMethod('WarehouseServices', 'searchByBarcode')
  async searchByBarcode(data: {
    platformId: number;
    barcode: string;
    warehouseId?: number;
    stockZoneId?: number;
  }) {
    const result = await this.barcodeService.searchByBarcode(data.platformId, data.barcode, data.warehouseId, data.stockZoneId);
    return {
      barcodes: result,
    };
  }

  @GrpcMethod('WarehouseServices', 'getProductStockQuantities')
  async getProductStockQuantities(data: {
    platformId: number;
    warehouseId: number;
    stockZoneId?: number;
    productIds?: number[];
  }) {
    const platformId = data?.platformId !== 0 ? data.platformId : undefined;
    const warehouseId = data?.warehouseId !== 0 ? data.warehouseId : undefined;
    const stockZoneId = data?.stockZoneId !== 0 ? data.stockZoneId : undefined;
    const productIds = data?.productIds && data.productIds.length > 0 && data.productIds;

    const result = await this.barcodeStockService.getBarcodeStocksWithProduct(
      platformId,
      warehouseId,
      stockZoneId,
      productIds,
    );

    return {
      barcodeStocks: result,
    };
  }

  @GrpcMethod('WarehouseServices', 'exportWarehouseImportTransaction')
  async exportWarehouseImportTransaction(data: { platformId: number, filter: FilterImportTransactionDto }) {
    const { platformId, filter } = data;
    const results = await this.importTransactionService.export(platformId, filter);
    return { results };
  }

  @GrpcMethod('WarehouseServices', 'exportWarehouseExportTransaction')
  async exportWarehouseExportTransaction(data: { platformId: number, filter: FilterExportTransactionsDto }) {
    const { platformId, filter } = data;
    const results = await this.exportTransactionsService.exportExportTransactions(platformId, filter);
    return { results };
  }

  @GrpcMethod('WarehouseServices', 'getAmountToBeExported')
  async getAmountToBeExported(data: { platformId: number }) {
    const result = await this.exportRequestsService.getAmountToBeExported(data.platformId);
    return { products: result };
  }

  @GrpcMethod('WarehouseServices', 'getAmountToBeImported')
  async getAmountToBeImported(data: { platformId: number }) {
    const result = await this.importRequestService.getAmountToBeImported(data.platformId);
    return { products: result };
  }

  @GrpcMethod('WarehouseServices', 'getStocks')
  async getStocks(data: { platformId: number }) {
    const result = await this.productStocksService.getStocks(data.platformId);
    return { stocks: result };
  }

  @GrpcMethod('WarehouseServices', 'getImportRequestByReferenceCode')
  async getImportRequestByReferenceCode(data: { platformId: number, referenceCode: string }) {
    const result = await this.importRequestService.getByReferenceCode(data.platformId, data.referenceCode);
    return { importRequest: result };
  }

  @GrpcMethod('WarehouseServices', 'getProductStocks')
  async getProductStocks(data: {
    platformId: number;
    productIds: number[];
    warehouseId?: number;
  }) {
    if (!data.productIds || data?.productIds?.length === 0) return { productStocks: [] };

    const result = await this.productStocksService.findByProductIds(
      data.platformId,
      data.productIds,
      data.warehouseId,
    );

    return {
      productStocks: result,
    };
  }

  @GrpcMethod('WarehouseServices', 'getAmountOfProductExportedSkinCare')
  async getAmountOfProductExportedSkinCare(data: { platformId: number, from: string, to: string }) {
    const result = await this.exportTransactionsService.getAmountOfProductExportedSkinCare(data.platformId, data.from, data.to);
    return { exportedSkinCares: result };
  }
}
