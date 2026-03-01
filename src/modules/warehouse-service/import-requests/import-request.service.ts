import { Injectable } from '@nestjs/common';

import { COMMON_CONSTANT, Errors, ImportTypeNames } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { generateCode, makePaginationResponse } from '@n-utils';
import { ImportRequestStatus } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { CategoriesRepository } from '../categories/categories.repository';
import { CreateImportRequestParams } from './dto/create-import-request.dto';
import { FilterImportRequestParams } from './dto/filter-import-requests.dto';
import { UpdateImportRequestParams } from './dto/update-import-request.dto';
import { ImportRequestRepository } from './import-request.repository';
import { CreateImportRequestWithImportTransactionDto } from './dto/create-import-request-with-import-transaction.dto';
import { CreateImportTransactionDto } from '../import-transactions/dto/create-import-transaction.dto';
import { ImportTransactionService } from '../import-transactions/import-transaction.service';

@Injectable()
export class ImportRequestService {
  constructor(
    private readonly importRequestRepository: ImportRequestRepository,
    private readonly importTransactionsService: ImportTransactionService,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async createImportRequestWithImportTransaction(creatorUser: GetUserDto, data: CreateImportRequestWithImportTransactionDto) {
    const {
      stockZoneId,
      transactionItems,
      ...rest
    } = data;

    return this.txHost.withTransaction(async () => {
      const importRequest = await this.create(creatorUser, rest);

      const importTransactionBody: CreateImportTransactionDto = {
        code: undefined,
        requestId: importRequest.id,
        stockZoneId,
        transactionItems,
      };

      const importTransaction = await this.importTransactionsService.create(creatorUser, importTransactionBody);

      return {
        createdImportRequestId: importRequest.id,
        createdImportTransactionId: importTransaction.id,
      };
    });
  }

  async create(creatorUser: GetUserDto, data: CreateImportRequestParams) {
    const { platformId } = creatorUser;
    const { typeId, warehouseId } = data;

    const checkTypeExist = await this.categoriesRepository.checkCategoriesExistence([typeId], platformId);
    if (!checkTypeExist) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }
    const checkWareHouseExist = await this.categoriesRepository.checkCategoriesExistence([warehouseId], platformId);
    if (!checkWareHouseExist) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    return this.createWithTransaction(creatorUser, data);
  }

  async createWithTransaction(creatorUser: GetUserDto, data: CreateImportRequestParams) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;
    const {
      items, typeId, warehouseId, ...rest
    } = data;

    if (!rest.code || rest.code.trim() === '') {
      const { IMPORT_REQUEST_CODE_PREFIX } = COMMON_CONSTANT;
      data.code = generateCode(IMPORT_REQUEST_CODE_PREFIX);
    }

    const importRequest = await this.importRequestRepository.findByCode(platformId, data.code);
    if (importRequest) {
      throw new BaseException(Errors.WAREHOUSE.CODE_IMPORT_REQUEST_EXIST);
    }

    const listItems = items.map((item) => ({
      ...item,
      creatorId,
      creatorName,
      platformId,
    }));

    return this.importRequestRepository.create({
      ...rest,
      code: data.code,
      warehouseId,
      typeId,
      creatorId,
      creatorName,
      platformId,
    }, listItems);
  }

  async findImportRequests(platformId: number, filter: FilterImportRequestParams) {
    const { page, pageSize } = filter;
    const data = await this.importRequestRepository.findImportRequests(
      platformId,
      filter,
    );

    const { count } = await this.importRequestRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async export(platformId: number, filter: FilterImportRequestParams) {
    const data = await this.importRequestRepository.export(
      platformId,
      filter,
    );

    return data;
  }

  async close(platformId: number, importRequestId: number) {
    const importRequest = await this.importRequestRepository.findImportRequestById(platformId, importRequestId, { type: true });

    if (!importRequest) {
      throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_FOUND);
    }

    if (importRequest.status !== ImportRequestStatus.PARTIAL_OPEN && importRequest.status !== ImportRequestStatus.NEW) {
      throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_FOUND);
    }

    if (importRequest.type.name === ImportTypeNames.WAREHOUSE_TRANSFER || importRequest.type.name === ImportTypeNames.ZONE_TRANSFER) {
      throw new BaseException(Errors.WAREHOUSE.CANNOT_CLOSE_IMPORT_REQUEST);
    }

    return this.importRequestRepository.close(platformId, importRequestId);
  }

  async cancel(platformId: number, importRequestId: number) {
    const importRequest = await this.importRequestRepository.findImportRequestById(platformId, importRequestId, { type: true });

    if (!importRequest) {
      throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_OPEN);
    }

    if (importRequest.status !== ImportRequestStatus.NEW) {
      throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_NEW);
    }

    if (importRequest.type.name === ImportTypeNames.WAREHOUSE_TRANSFER || importRequest.type.name === ImportTypeNames.ZONE_TRANSFER) {
      throw new BaseException(Errors.WAREHOUSE.CANNOT_CANCEL_IMPORT_REQUEST);
    }

    return this.txHost.withTransaction(async () => {
      await this.importTransactionsService.cancelDraftImportTransaction(platformId, importRequestId);
      return this.importRequestRepository.cancel(platformId, importRequestId);
    });
  }

  async cancelByReferenceCode(platformId: number, referenceCode: string) {
    const importRequest = await this.importRequestRepository.findByReferenceCode(platformId, referenceCode);

    if (!importRequest) { throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_FOUND); }

    if (importRequest.status !== ImportRequestStatus.NEW) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_STATUS_NOT_NEW);

    return this.txHost.withTransaction(async () => {
      await this.importTransactionsService.cancelDraftImportTransaction(platformId, importRequest.id);
      return this.importRequestRepository.cancel(platformId, importRequest.id);
    });
  }

  async clone(importRequestId: number, user: GetUserDto) {
    const importRequest = await this.importRequestRepository.findImportRequestById(user.platformId, importRequestId);

    if (!importRequest) {
      throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_FOUND);
    }

    if (importRequest.type.name === ImportTypeNames.RETURNED_ORDER ||
      importRequest.type.name === ImportTypeNames.WAREHOUSE_TRANSFER ||
      importRequest.type.name === ImportTypeNames.ZONE_TRANSFER
    ) throw new BaseException(Errors.WAREHOUSE.CANNOT_DUPLICATE_IMPORT_REQUEST);

    const code = generateCode(COMMON_CONSTANT.IMPORT_REQUEST_CODE_PREFIX);
    const data: UpdateImportRequestParams = {
      importRequestId, platformId: user.platformId, code, creatorName: user.name, creatorId: user.id,
    };
    return this.importRequestRepository.clone(data);
  }

  async getById(platformId: number, exportRequestId: number) {
    return this.importRequestRepository.findImportRequestById(platformId, exportRequestId, {
      items: true,
      warehouse: true,
      type: true,
    });
  }

  async getByReferenceCode(platformId: number, referenceCode: string) {
    return this.importRequestRepository.findByReferenceCode(platformId, referenceCode, {
      items: true,
      warehouse: true,
      type: true,
    });
  }

  async deleteById(platformId: number, importRequestId: number) {
    const importRequest = await this.importRequestRepository.findImportRequestById(platformId, importRequestId);

    if (!importRequest) { throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_FOUND); }

    if (importRequest.status !== ImportRequestStatus.NEW) throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_NEW);

    return this.importRequestRepository.deleteById(platformId, importRequestId);
  }

  async getAmountToBeImported(platformId: number) {
    const data = await this.importRequestRepository.getAmountToBeImported(platformId);

    const formattedData = data.map((item) => ({
      ...item,
      quantityToImport: Number(item.quantityToImport),
    }));

    return formattedData;
  }
}
