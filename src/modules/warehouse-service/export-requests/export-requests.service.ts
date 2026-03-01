import { COMMON_CONSTANT, Errors, ExportTypeNames } from '@n-constants';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { ExportRequestStatus } from '@prisma/client';

import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { generateCode, makePaginationResponse } from '@n-utils';
import { CategoriesRepository } from '../categories/categories.repository';
import { CreateExportTransactionDto } from '../export-transactions/dtos/create-export-transaction.dto';
import { ExportTransactionsService } from '../export-transactions/export-transactions.service';
import { ProductStockService } from '../product-stocks/product-stocks.service';
import { CreateExportRequestWithExportTransactionDto } from './dtos/create-export-request-with-export-transaction.dto';
import { CreateExportRequestParams } from './dtos/create-export-request.dto';
import { FilterExportRequestParams } from './dtos/filter-export-requests.dto';
import { ExportRequestsRepository } from './export-requests.repository';

@Injectable()
export class ExportRequestsService {
  constructor(
    private readonly exportRequestsRepository: ExportRequestsRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly productStockService: ProductStockService,
    private readonly exportTransactionsService: ExportTransactionsService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findExportRequests(platformId: number, filter: FilterExportRequestParams) {
    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE } = filter;
    const data = await this.exportRequestsRepository.findExportRequests(
      platformId,
      filter,
    );

    const { count } = await this.exportRequestsRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async getExportRequestById(platformId: number, exportRequestId: number) {
    return this.exportRequestsRepository.findOneWithProductStock(platformId, exportRequestId);
  }

  async createExportRequestWithExportTransaction(creatorUser: GetUserDto, data: CreateExportRequestWithExportTransactionDto) {
    const {
      stockZoneId,
      transactionItems,
      ...rest
    } = data;

    return this.txHost.withTransaction(async () => {
      const exportRequest = await this.create(creatorUser, rest);

      const exportTransactionBody: CreateExportTransactionDto = {
        code: undefined,
        requestId: exportRequest.id,
        stockZoneId,
        transactionItems,
      };

      const exportTransaction = await this.exportTransactionsService.createExportTransaction(creatorUser, exportTransactionBody);

      return {
        createdExportRequestId: exportRequest.id,
        createdExportTransactionId: exportTransaction.id,
      };
    });
  }

  async create(creatorUser: GetUserDto, data: CreateExportRequestParams) {
    const { platformId } = creatorUser;
    const { items, typeId, warehouseId } = data;

    const checkWareHouseExist = await this.categoriesRepository.checkCategoriesExistence([warehouseId], platformId);
    if (!checkWareHouseExist) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    const exportType = await this.categoriesRepository.getCategoryById(typeId, platformId);
    if (!exportType) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    if (exportType.name === ExportTypeNames.SALES_ORDER) {
      const checkAvailableQuantity = await this.productStockService.checkAvailableQuantity(platformId, warehouseId, items);
      if (!checkAvailableQuantity) {
        throw new BaseException(Errors.WAREHOUSE.STOCK_SHORTAGE);
      }
    }

    return this.createWithTransaction(creatorUser, data, exportType.name);
  }

  async createWithTransaction(creatorUser: GetUserDto, data: CreateExportRequestParams, exportTypeName: string) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;
    const {
      items, typeId, warehouseId, ...rest
    } = data;

    if (!rest.code || rest.code.trim() === '') {
      const { EXPORT_REQUEST_CODE_PREFIX } = COMMON_CONSTANT;
      data.code = generateCode(EXPORT_REQUEST_CODE_PREFIX);
    }

    const exportRequest = await this.exportRequestsRepository.findByCode(platformId, data.code);
    if (exportRequest) {
      throw new BaseException(Errors.WAREHOUSE.CODE_EXPORT_REQUEST_EXIST);
    }

    const listItems = items.map((item) => ({
      ...item,
      creatorId,
      creatorName,
      platformId,
    }));
    return this.txHost.withTransaction(async () => {
      const createdExportRequest = await this.exportRequestsRepository.create({
        ...rest,
        warehouseId,
        typeId,
        code: data.code,
        creatorId,
        creatorName,
        platformId,
      }, listItems);

      if (exportTypeName === ExportTypeNames.SALES_ORDER) {
        const uniqueProductIds = [...new Set(items.map((item) => item.productId))];

        await this.productStockService.updateAvailableQuantityByProductIds(warehouseId, platformId, uniqueProductIds);
      }

      return createdExportRequest;
    });
  }

  async export(platformId: number, filter: FilterExportRequestParams) {
    const data = await this.exportRequestsRepository.export(
      platformId,
      filter,
    );

    return data;
  }

  async close(platformId: number, exportRequestId: number) {
    const exportRequest = await this.exportRequestsRepository.findExportRequestById(platformId, exportRequestId, { type: true });

    if (!exportRequest) { throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_NOT_FOUND); }

    if (exportRequest.status !== ExportRequestStatus.PARTIAL_OPEN) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_STATUS_NOT_OPEN);

    if (exportRequest.type.name === ExportTypeNames.WAREHOUSE_TRANSFER || exportRequest.type.name === ExportTypeNames.ZONE_TRANSFER) {
      throw new BaseException(Errors.WAREHOUSE.CANNOT_CLOSE_EXPORT_REQUEST);
    }

    await this.exportTransactionsService.cancelDraftExportTransactions(platformId, exportRequestId);

    return this.exportRequestsRepository.close(exportRequestId);
  }

  async cancel(platformId: number, exportRequestId: number) {
    const exportRequest = await this.exportRequestsRepository.findExportRequestById(platformId, exportRequestId, { type: true, warehouseExportRequestItems: true });
    if (!exportRequest) { throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_NOT_FOUND); }
    if (exportRequest.status !== ExportRequestStatus.NEW) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_STATUS_NOT_NEW);

    if (exportRequest.type.name === ExportTypeNames.WAREHOUSE_TRANSFER || exportRequest.type.name === ExportTypeNames.ZONE_TRANSFER) {
      throw new BaseException(Errors.WAREHOUSE.CANNOT_CANCEL_EXPORT_REQUEST);
    }

    return this.txHost.withTransaction(async () => {
      const updatedExportRequest = await this.exportRequestsRepository.cancel(platformId, exportRequestId);

      const productIds = [...new Set(exportRequest.warehouseExportRequestItems.map(({ productId }) => Number(productId)))];
      await this.productStockService.updateAvailableQuantityByProductIds(exportRequest.warehouseId, platformId, productIds);
      return updatedExportRequest;
    });
  }

  async duplicate(exportRequestId: number, user: GetUserDto) {
    const exportRequest = await this.exportRequestsRepository.findExportRequestById(user.platformId, exportRequestId);

    if (!exportRequest) {
      throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_NOT_FOUND);
    }

    if (exportRequest.type.name === ExportTypeNames.SALES_ORDER || exportRequest.type.name === ExportTypeNames.WAREHOUSE_TRANSFER
      || exportRequest.type.name === ExportTypeNames.ZONE_TRANSFER
    ) throw new BaseException(Errors.WAREHOUSE.CANNOT_DUPLICATE_EXPORT_REQUEST);

    const { EXPORT_REQUEST_CODE_PREFIX } = COMMON_CONSTANT;
    const code = generateCode(EXPORT_REQUEST_CODE_PREFIX);

    const data = await this.exportRequestsRepository.duplicate(code, exportRequestId, user);
    return data;
  }

  async cancelByReferenceCode(platformId: number, referenceCode: string) {
    const exportRequest = await this.exportRequestsRepository.findByReferenceCode(platformId, referenceCode);

    if (!exportRequest) { throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_NOT_FOUND); }

    if (exportRequest.status !== ExportRequestStatus.NEW) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_STATUS_NOT_NEW);

    return this.txHost.withTransaction(async () => {
      await this.exportTransactionsService.cancelDraftExportTransactions(platformId, exportRequest.id);
      return this.exportRequestsRepository.cancel(platformId, exportRequest.id);
    });
  }

  async deleteById(platformId: number, exportRequestId: number) {
    const exportRequest = await this.exportRequestsRepository.findExportRequestById(platformId, exportRequestId, {
      warehouseExportTransactions: true,
    });

    if (!exportRequest) { throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_NOT_FOUND); }

    if (exportRequest.warehouseExportTransactions.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      for (const exportTransaction of exportRequest.warehouseExportTransactions) {
        await this.exportTransactionsService.deleteExportTransactionById(platformId, exportTransaction.id);
      }
    }

    return this.exportRequestsRepository.deleteById(platformId, exportRequestId);
  }

  async getAmountToBeExported(platformId: number) {
    const data = await this.exportRequestsRepository.getAmountToBeExported(platformId);

    const formattedData = data.map((item) => ({
      ...item,
      quantityToExport: Number(item.quantityToExport),
    }));

    return formattedData;
  }
}
