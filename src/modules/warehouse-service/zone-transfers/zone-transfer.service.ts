import {
  COMMON_CONSTANT, Errors, ExportTypeNames, ImportTypeNames,
} from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { generateCode, makePaginationResponse } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { CategoryType, ExportRequestStatus, ImportRequestStatus } from '@prisma/client';
import { BarcodeStockService } from '../barcode-stocks/barcode-stock.service';
import { CategoriesRepository } from '../categories/categories.repository';
import { ExportRequestsRepository } from '../export-requests/export-requests.repository';
import { ExportTransactionsRepository } from '../export-transactions/export-transactions.repository';
import { ImportRequestRepository } from '../import-requests/import-request.repository';
import { ImportTransactionRepository } from '../import-transactions/import-transaction.repository';
import { ProductStockService } from '../product-stocks/product-stocks.service';
import { CreateZoneTransferParams } from './dto/create-zone-transfer.dto';
import { FilterZoneTransferParams } from './dto/filter-zone-transfer.dto';
import { ZoneTransferRepository } from './zone-transfer.repository';

type ICreator = {
  creatorId: number;
  creatorName: string;
};

type Metadata = {
  isSaleArea: boolean;
  warehouseId: number;
};

@Injectable()
export class ZoneTransferService {
  constructor(
    private readonly zoneTransferRepository: ZoneTransferRepository,
    private readonly categoryRepository: CategoriesRepository,
    private readonly exportRequestsRepository: ExportRequestsRepository,
    private readonly importRequestRepository: ImportRequestRepository,
    private readonly barcodeStockService: BarcodeStockService,
    private readonly productStockService: ProductStockService,
    private readonly exportTransactionRepository: ExportTransactionsRepository,
    private readonly importTransactionRepository: ImportTransactionRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findAll(platformId: number, filter: FilterZoneTransferParams) {
    const { page, pageSize } = filter;
    const data = await this.zoneTransferRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.zoneTransferRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async export(platformId: number, filter: FilterZoneTransferParams) {
    return this.zoneTransferRepository.export(
      platformId,
      filter,
    );
  }

  async create(creatorUser: GetUserDto, data: CreateZoneTransferParams) {
    const { id: creatorId, name: creatorName, platformId } = creatorUser;
    const {
      warehouseId, importedZoneId, exportedZoneId, code, items, ...rest
    } = data;

    const checkWarehouseExist = await this.categoryRepository.checkCategoriesExistence([warehouseId], platformId);
    if (!checkWarehouseExist) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    if (importedZoneId === exportedZoneId) {
      throw new BaseException(Errors.WAREHOUSE.DIFFERENT_ZONES_REQUIRED);
    }

    const importedZoneExist = await this.categoryRepository.getCategoryById(importedZoneId, platformId);
    const importedZoneMeta = importedZoneExist.metadata as Metadata;
    if (!importedZoneExist || importedZoneMeta.warehouseId !== warehouseId) {
      throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
    }
    const exportZoneExist = await this.categoryRepository.getCategoryById(exportedZoneId, platformId);
    const exportedZoneMeta = exportZoneExist.metadata as Metadata;
    if (!exportZoneExist || exportedZoneMeta.warehouseId !== warehouseId) {
      throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
    }

    const { ZONE_TRANSFER_CODE_PREFIX } = COMMON_CONSTANT;
    const formattedCode = code || generateCode(ZONE_TRANSFER_CODE_PREFIX);
    const zoneTransfer = await this.zoneTransferRepository.findByCode(platformId, formattedCode);
    if (zoneTransfer) {
      throw new BaseException(Errors.WAREHOUSE.ZONE_TRANSFER_CODE_EXIST);
    }

    items.forEach((item) => {
      const { barcodes } = item;
      if (!barcodes || barcodes.length === 0) {
        throw new BaseException(Errors.WAREHOUSE.BARCODE_REQUIRED);
      }

      barcodes?.forEach(({ quantity }) => {
        if (quantity <= 0) {
          throw new BaseException(Errors.WAREHOUSE.BARCODE_REQUIRED);
        }
      });
    });

    const barcodeIdGroups = new Map();
    const productIdGroups = new Map<number, number>();
    items.forEach(({ productId, barcodes }) => {
      barcodes.forEach(({ barcodeId, quantity }) => {
        // Update barcodeIdGroups
        if (barcodeIdGroups.has(barcodeId)) {
          barcodeIdGroups.get(barcodeId).quantity += quantity;
        } else {
          barcodeIdGroups.set(barcodeId, { barcodeId, quantity });
        }

        // Update productIdGroups
        productIdGroups.set(productId, (productIdGroups.get(productId) || 0) + quantity);
      });
    });
    const uniqueBarcodeQuantityValues = Array.from(barcodeIdGroups.values());

    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      const createdTransfer = await this.zoneTransferRepository.create({
        ...rest,
        warehouseId,
        importedZoneId,
        exportedZoneId,
        creatorId,
        creatorName,
        code: formattedCode,
        platformId,
      }, items);

      const { exportRequestId, importRequestId } = await this.createRequests(platformId, { creatorId, creatorName }, {
        ...data,
        code: formattedCode,
      });

      await this.createTransactionRecords(platformId, { creatorId, creatorName }, {
        ...data,
        code: formattedCode,
        exportRequestId,
        importRequestId,
      });

      await this.barcodeStockService.upsertMany({
        platformId,
        stockZoneId: data.exportedZoneId,
        warehouseId: data.warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'decrement');
      await this.barcodeStockService.upsertMany({
        platformId,
        stockZoneId: data.importedZoneId,
        warehouseId: data.warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'increment');

      if (importedZoneMeta.isSaleArea !== exportedZoneMeta.isSaleArea) {
        const action = importedZoneMeta.isSaleArea ? 'increment' : 'decrement';
        await this.productStockService.updateAvailableQuantities({
          platformId,
          warehouseId: data.warehouseId,
          items: productIdGroups,
        }, action);
      }

      return createdTransfer;
    });
  }

  private async getRequestTypes(platformId: number) {
    const exportTypes = await this.categoryRepository.getCategories(platformId, CategoryType.export_type);
    const importTypes = await this.categoryRepository.getCategories(platformId, CategoryType.import_type);
    const exportTypeId = exportTypes.find((type) => type.name === ExportTypeNames.ZONE_TRANSFER)?.id;
    const importTypeId = importTypes.find((type) => type.name === ImportTypeNames.ZONE_TRANSFER)?.id;
    return { exportTypeId, importTypeId };
  }

  private async createRequests(platformId: number, creator: ICreator, data: CreateZoneTransferParams) {
    const { IMPORT_REQUEST_CODE_PREFIX, EXPORT_REQUEST_CODE_PREFIX } = COMMON_CONSTANT;
    const { warehouseId, code, items } = data;
    const importRequestItems = [];
    const exportRequestItems = [];

    items.forEach((item) => {
      const quantity = item.barcodes.reduce((acc, barcode) => acc + barcode.quantity, 0);
      const el = {
        platformId,
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        uomId: item.uomId,
        uomName: item.uomName,
        lineItemId: item.itemLineId,
        requestedQuantity: quantity,
        ...creator,
      };
      importRequestItems.push({ ...el, importedQuantity: quantity });
      exportRequestItems.push({ ...el, exportedQuantity: quantity });
    });

    const { exportTypeId, importTypeId } = await this.getRequestTypes(platformId);

    const exportRequest = await this.exportRequestsRepository.create({
      ...creator,
      referenceCode: code,
      typeId: exportTypeId,
      warehouseId,
      code: generateCode(EXPORT_REQUEST_CODE_PREFIX),
      platformId,
      status: ExportRequestStatus.DONE,
    }, exportRequestItems);

    const importRequest = await this.importRequestRepository.create({
      ...creator,
      referenceCode: code,
      typeId: importTypeId,
      warehouseId,
      code: generateCode(IMPORT_REQUEST_CODE_PREFIX),
      platformId,
      status: ImportRequestStatus.DONE,
    }, importRequestItems);

    return { exportRequestId: exportRequest.id, importRequestId: importRequest.id };
  }

  private async createTransactionRecords(platformId: number, creator: ICreator, data: CreateZoneTransferParams & { exportRequestId: number, importRequestId: number }) {
    const { IMPORT_TRANSACTION_CODE_PREFIX, EXPORT_TRANSACTION_CODE_PREFIX } = COMMON_CONSTANT;
    const {
      exportedZoneId, exportRequestId, importRequestId, importedZoneId, items,
    } = data;
    const transactionItems = items.flatMap((item) => item.barcodes.map((barcode) => ({
      ...barcode,
      itemLineId: item.itemLineId,
      platformId,
    })));

    await this.exportTransactionRepository.createExportTransaction({
      code: generateCode(EXPORT_TRANSACTION_CODE_PREFIX),
      stockZoneId: exportedZoneId,
      requestId: exportRequestId,
      ...creator,
      platformId,
    }, transactionItems);

    await this.importTransactionRepository.createImportTransaction({
      code: generateCode(IMPORT_TRANSACTION_CODE_PREFIX),
      stockZoneId: importedZoneId,
      requestId: importRequestId,
      ...creator,
      platformId,
    }, transactionItems);
  }

  async findOne(id: number, platformId: number) {
    const zoneTransfer = await this.zoneTransferRepository.findById(
      platformId,
      id,
      true,
      true,
      true,
    );

    if (!zoneTransfer) {
      throw new BaseException(Errors.WAREHOUSE.ZONE_TRANSFER_NOT_FOUND);
    }
    return zoneTransfer;
  }
}
