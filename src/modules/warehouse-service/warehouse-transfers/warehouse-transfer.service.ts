import { Injectable, Inject } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';

import {
  COMMON_CONSTANT, Errors, ExportTypeNames,
  SortOrder,
} from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { generateCode, makePaginationResponse } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import {
  CategoryType, Prisma, WarehouseServiceWarehouseTransferItem, WarehouseTransferStatus,
} from '@prisma/client';
import { firstValueFrom } from 'rxjs';
import { GetListProductBySkusRequest, GetListProductBySkusResponse } from '@n-protos/gen/src/protos/product-services_pb';
import { CategoriesRepository } from '../categories/categories.repository';
import { ExportRequestsService } from '../export-requests/export-requests.service';
import { WarehouseTransferItemRepository } from '../warehouse-transfer-item/warehouse-transfer-item.service';
import { CreateWarehouseTransferItemParams } from './dto/create-warehouse-transfer-item.dto';
import { CreateWarehouseTransferParams } from './dto/create-warehouse-transfer.dto';
import { FilterWarehouseTransferParams } from './dto/filter-warehouse-transfers.dto';
import { UpdateWarehouseTransferParams } from './dto/update-warehouse-transfer.dto';
import { WarehouseTransferRepository } from './warehouse-transfer.repository';
import { ImportWarehouseTransferDto, WarehouseTransferErrorData, WarehouseTransferSuccessData } from './dto/import-warehouse-transfer.dto';

@Injectable()
export class WarehouseTransferService {
  private productGrpcClient;

  constructor(
    private readonly warehouseTransferRepository: WarehouseTransferRepository,
    private readonly warehouseTransferItemRepository: WarehouseTransferItemRepository,
    private readonly exportRequestsService: ExportRequestsService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly categoriesRepository: CategoriesRepository,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
  ) {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
  }

  async createMany(creatorUser: GetUserDto, data: ImportWarehouseTransferDto[]) {
    const successData: WarehouseTransferSuccessData[] = [];
    const errorData: WarehouseTransferErrorData[] = [];

    const [warehouses, uoms] = await Promise.all([
      this.categoriesRepository.getCategories(creatorUser.platformId, 'warehouse'),
      this.categoriesRepository.getCategories(creatorUser.platformId, 'unit_of_measurement'),
    ]);

    const productIds = data?.flatMap((item) => item.items?.filter((i) => i.productSku)?.map((i) => i.productSku));

    const productStocks = await this.warehouseTransferRepository.findPhysicalQuantityBySkus(creatorUser.platformId, productIds);
    const getListProductBySkusBody = new GetListProductBySkusRequest({
      platformId: creatorUser.platformId,
      skus: productIds,
    });

    const getListProductBySkus = this.productGrpcClient.getListProductBySkus(getListProductBySkusBody);

    const getListProductBySkusResponse = new GetListProductBySkusResponse(await firstValueFrom(getListProductBySkus));

    const { products } = getListProductBySkusResponse;

    // eslint-disable-next-line no-restricted-syntax
    for await (const warehouseTransfer of data) {
      try {
        const errorMessages: {
          transfer: string[];
          transferItems: Record<number, string[]>;
        } = {
          transfer: [],
          transferItems: {},
        };
        const {
          items, exportWarehouseId, importWarehouseId, note,
        } = warehouseTransfer;

        if (!exportWarehouseId) {
          errorMessages.transfer.push(Errors.WAREHOUSE.EXPORT_WAREHOUSE_ID_REQUIRED.message);
        } else {
          const exportWarehouse = warehouses.find((warehouse) => warehouse.id === exportWarehouseId);
          if (!exportWarehouse) {
            errorMessages.transfer.push(Errors.WAREHOUSE.EXPORT_WAREHOUSE_NOT_FOUND.message);
          }
        }

        if (!importWarehouseId) {
          errorMessages.transfer.push(Errors.WAREHOUSE.IMPORT_WAREHOUSE_ID_REQUIRED.message);
        } else {
          const importWarehouse = warehouses.find((warehouse) => warehouse.id === importWarehouseId);
          if (!importWarehouse) {
            errorMessages.transfer.push(Errors.WAREHOUSE.IMPORT_WAREHOUSE_NOT_FOUND.message);
          }
        }

        if (exportWarehouseId && importWarehouseId && exportWarehouseId === importWarehouseId) {
          errorMessages.transfer.push(Errors.WAREHOUSE.DIFFERENT_WAREHOUSES_REQUIRED.message);
        }

        // Validate items
        items.forEach((i) => {
          errorMessages.transferItems[i.rowIndex] = [];
          if (!i?.productSku) {
            errorMessages.transferItems[i.rowIndex].push(Errors.PRODUCT.SKU_INVALID.message);
          }
          if (!i?.quantity || i?.quantity <= 0) {
            errorMessages.transferItems[i.rowIndex].push(Errors.PRODUCT.PRODUCT_QUANTITY_INVALID.message);
          }
        });

        // Map items with product details
        const customItems = items.map((i) => {
          const product = products.find((p) => p.sku === i.productSku);
          if (!product) {
            errorMessages.transferItems[i.rowIndex].push(Errors.PRODUCT.PRODUCT_SKU_NOT_FOUND.message);
            return null;
          }

          const productStock = productStocks.find((p) => p.sku === (typeof i.productSku === 'string' ? i.productSku : (i.productSku as number).toString()) && p.warehouseId === exportWarehouseId);
          if (!productStock || productStock.physicalQuantity < i.quantity) {
            errorMessages.transferItems[i.rowIndex].push(Errors.WAREHOUSE.STOCK_SHORTAGE.message);
            return null;
          }

          return {
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            uomId: product.uomId,
            uomName: uoms.find((u) => u.id === product.uomId)?.name,
            requestedQuantity: i.quantity,
          };
        });
        if (errorMessages?.transfer?.length > 0 || Object.values(errorMessages?.transferItems).some((errors) => errors.length > 0)) {
          const errorRows = warehouseTransfer.items.map((i) => ({
            productSku: i.productSku,
            productName: i?.productName ?? products.find((p) => p.sku === i.productSku)?.name,
            exportWarehouseId: `${warehouseTransfer.exportWarehouseId} - ${warehouses.find((warehouse) => warehouse.id === warehouseTransfer.exportWarehouseId)?.name}`,
            importWarehouseId: `${warehouseTransfer.importWarehouseId} - ${warehouses.find((warehouse) => warehouse.id === warehouseTransfer.importWarehouseId)?.name}`,
            quantity: i.quantity,
            errorMessage: (errorMessages?.transfer?.join(', ') || '') + (errorMessages?.transferItems[i.rowIndex]?.join(', ') || ''),
          }));

          errorData.push(...errorRows);
        } else {
          // Create warehouse transfer
          const createdTransfer = await this.createWithoutValidate(creatorUser, {
            exportWarehouseId,
            importWarehouseId,
            note,
            items: customItems?.map((i, index) => ({
              ...i,
              itemLineId: index + 1,
            })),
          });

          successData.push({
            id: createdTransfer.id,
            code: createdTransfer.code,
            exportWarehouseId,
            exportWarehouseName: warehouses.find((warehouse) => warehouse.id === exportWarehouseId)?.name,
            importWarehouseId,
            importWarehouseName: warehouses.find((warehouse) => warehouse.id === importWarehouseId)?.name,
            totalProducts: createdTransfer?.items?.length,
            totalQuantities: createdTransfer?.items?.reduce((acc, item) => acc + item.requestedQuantity, 0),
          });
        }
      } catch (error) {
        const errorRows = warehouseTransfer.items.map((i) => ({
          productSku: i.productSku,
          productName: i?.productName ?? products.find((p) => p.sku === i.productSku)?.name,
          exportWarehouseId: `${warehouseTransfer.exportWarehouseId} - ${warehouses.find((warehouse) => warehouse.id === warehouseTransfer.exportWarehouseId)?.name}`,
          importWarehouseId: `${warehouseTransfer.importWarehouseId} - ${warehouses.find((warehouse) => warehouse.id === warehouseTransfer.importWarehouseId)?.name}`,
          quantity: i.quantity,
          errorMessage: 'Import warehouse transfer failed',
        }));
        errorData.push(...errorRows);
      }
    }

    return { successData, errorData };
  }

  async createWithoutValidate(creatorUser: GetUserDto, data: CreateWarehouseTransferParams) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;
    const {
      items, exportWarehouseId, importWarehouseId, code, ...rest
    } = data;

    let formattedCode = code;

    if (!code || code.trim() === '') {
      const { WAREHOUSE_TRANSFER_CODE_PREFIX } = COMMON_CONSTANT;
      formattedCode = generateCode(WAREHOUSE_TRANSFER_CODE_PREFIX);
    }

    const listItems = items.map((item) => ({
      ...item,
      creatorId,
      creatorName,
      platformId,
    }));

    const exportTypes = await this.categoriesRepository.getCategories(platformId, 'export_type');
    const exportType = exportTypes.find((type) => type.name === ExportTypeNames.WAREHOUSE_TRANSFER);

    const createdTransferTransaction = await this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      const createdTransfer = await this.warehouseTransferRepository.create({
        ...rest,
        code: formattedCode,
        exportWarehouseId,
        importWarehouseId,
        creatorId,
        creatorName,
        platformId,
      }, listItems);

      await this.exportRequestsService.createWithTransaction(creatorUser, {
        typeId: exportType.id,
        warehouseId: exportWarehouseId,
        referenceCode: formattedCode,
        items: items.map(({ itemLineId, ...other }) => ({
          ...other,
          lineItemId: itemLineId,
        })),
        ...rest,
      }, exportType.name);

      return createdTransfer;
    });

    return createdTransferTransaction;
  }

  async create(creatorUser: GetUserDto, data: CreateWarehouseTransferParams) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;
    const {
      items, exportWarehouseId, importWarehouseId, code, ...rest
    } = data;

    if (exportWarehouseId === importWarehouseId) {
      throw new BaseException(Errors.WAREHOUSE.DIFFERENT_WAREHOUSES_REQUIRED);
    }

    const checkExportWareHouseExist = await this.categoriesRepository.checkCategoriesExistence([exportWarehouseId], platformId);
    if (!checkExportWareHouseExist) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    const checkImportWareHouseExist = await this.categoriesRepository.checkCategoriesExistence([importWarehouseId], platformId);
    if (!checkImportWareHouseExist) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    let formattedCode = code;

    if (!code || code.trim() === '') {
      const { WAREHOUSE_TRANSFER_CODE_PREFIX } = COMMON_CONSTANT;
      formattedCode = generateCode(WAREHOUSE_TRANSFER_CODE_PREFIX);
    }

    const warehouseTransfer = await this.warehouseTransferRepository.findByCode(platformId, formattedCode);
    if (warehouseTransfer) {
      throw new BaseException(Errors.WAREHOUSE.CODE_WAREHOUSE_TRANSFER_EXIST);
    }

    const listItems = items.map((item) => ({
      ...item,
      creatorId,
      creatorName,
      platformId,
    }));

    const exportTypes = await this.categoriesRepository.getCategories(platformId, 'export_type');
    const exportType = exportTypes.find((type) => type.name === ExportTypeNames.WAREHOUSE_TRANSFER);

    const createdTransferTransaction = await this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      const createdTransfer = await this.warehouseTransferRepository.create({
        ...rest,
        code: formattedCode,
        exportWarehouseId,
        importWarehouseId,
        creatorId,
        creatorName,
        platformId,
      }, listItems);

      await this.exportRequestsService.createWithTransaction(creatorUser, {
        typeId: exportType.id,
        warehouseId: exportWarehouseId,
        referenceCode: formattedCode,
        items: items.map(({ itemLineId, ...other }) => ({
          ...other,
          lineItemId: itemLineId,
        })),
        ...rest,
      }, exportType.name);

      return createdTransfer;
    });

    return createdTransferTransaction;
  }

  async createDraft(creatorUser: GetUserDto, data: CreateWarehouseTransferParams) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;
    const {
      items, exportWarehouseId, importWarehouseId, code, ...rest
    } = data;

    if (exportWarehouseId === importWarehouseId) {
      throw new BaseException(Errors.WAREHOUSE.DIFFERENT_WAREHOUSES_REQUIRED);
    }

    const checkExportWareHouseExist = await this.categoriesRepository.checkCategoriesExistence([exportWarehouseId], platformId);
    if (!checkExportWareHouseExist) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    const checkImportWareHouseExist = await this.categoriesRepository.checkCategoriesExistence([importWarehouseId], platformId);
    if (!checkImportWareHouseExist) {
      throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
    }

    let formattedCode = code;

    if (!code || code.trim() === '') {
      const { WAREHOUSE_TRANSFER_CODE_PREFIX } = COMMON_CONSTANT;
      formattedCode = generateCode(WAREHOUSE_TRANSFER_CODE_PREFIX);
    }

    const warehouseTransfer = await this.warehouseTransferRepository.findByCode(platformId, formattedCode);
    if (warehouseTransfer) {
      throw new BaseException(Errors.WAREHOUSE.CODE_WAREHOUSE_TRANSFER_EXIST);
    }

    const listItems = items.map((item) => ({
      ...item,
      creatorId,
      creatorName,
      platformId,
    }));

    const createdTransferTransaction = await this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => this.warehouseTransferRepository.create({
      ...rest,
      status: WarehouseTransferStatus.DRAFT,
      code: formattedCode,
      exportWarehouseId,
      importWarehouseId,
      creatorId,
      creatorName,
      platformId,
    }, listItems));

    return createdTransferTransaction;
  }

  async findWarehouseTransfers(platformId: number, filter: FilterWarehouseTransferParams) {
    const { page, pageSize } = filter;
    const data = await this.warehouseTransferRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.warehouseTransferRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async findWarehouseTransferById(platformId: number, id: number) {
    const warehouseTransfer = await this.warehouseTransferRepository.findById(platformId, id, {
      items: {
        orderBy: {
          itemLineId: SortOrder.ASC,
        },
      },
      importWarehouse: true,
      exportWarehouse: true,
    });

    if (!warehouseTransfer) {
      throw new BaseException(Errors.WAREHOUSE.WAREHOUSE_TRANSFER_NOT_FOUND);
    }

    const { exportWarehouse, importWarehouse, ...rest } = warehouseTransfer;

    return {
      exportWarehouseId: exportWarehouse.id,
      exportWarehouseName: exportWarehouse.name,
      exportWarehouseColor: exportWarehouse.color,
      importWarehouseId: importWarehouse.id,
      importWarehouseName: importWarehouse.name,
      importWarehouseColor: importWarehouse.color,
      ...rest,
    };
  }

  async cancel(platformId: number, id: number) {
    const warehouseTransfer = await this.warehouseTransferRepository.findById(platformId, id);

    if (!warehouseTransfer) {
      throw new BaseException(Errors.WAREHOUSE.WAREHOUSE_TRANSFER_NOT_FOUND);
    }

    if (warehouseTransfer.status !== WarehouseTransferStatus.NEW && warehouseTransfer.status !== WarehouseTransferStatus.DRAFT) {
      throw new BaseException(Errors.WAREHOUSE.WAREHOUSE_TRANSFER_NOT_NEW);
    }

    return this.txHost.withTransaction(async () => {
      if (warehouseTransfer.status === WarehouseTransferStatus.NEW) {
        await this.exportRequestsService.cancelByReferenceCode(platformId, warehouseTransfer.code);
      }

      return this.warehouseTransferRepository.cancel(platformId, id);
    });
  }

  async exportWarehouseTransfer(platformId: number, filter: FilterWarehouseTransferParams) {
    return this.warehouseTransferRepository.export(platformId, filter);
  }

  async getTemplate(platformId: number) {
    const [warehouses, products] = await Promise.all([
      this.categoriesRepository.getCategories(platformId, 'warehouse'),
      firstValueFrom(this.productGrpcClient.getListProductBySkus(new GetListProductBySkusRequest({
        platformId,
        skus: [],
      }))).then((response) => new GetListProductBySkusResponse(response).products),
    ]);

    const warehouseOptions = warehouses.map((warehouse) => ({
      id: warehouse.id,
      name: warehouse.name,
      description: warehouse.description,
    }));

    const productOptions = products.map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
    }))?.slice(0, 10);

    return {
      warehouses: warehouseOptions,
      products: productOptions,
    };
  }

  async update(creator: GetUserDto, id: number, data: UpdateWarehouseTransferParams) {
    const { platformId, id: creatorId, name: creatorName } = creator;
    const dataToUpdate: Prisma.WarehouseServiceWarehouseTransferUncheckedUpdateInput = {
      status: WarehouseTransferStatus.NEW,
    };
    const warehouseTransfer = await this.warehouseTransferRepository.findById(platformId, id, {
      items: true,
    });

    if (!warehouseTransfer) throw new BaseException(Errors.WAREHOUSE.WAREHOUSE_TRANSFER_NOT_FOUND);
    if (warehouseTransfer.status !== WarehouseTransferStatus.DRAFT) throw new BaseException(Errors.DEFAULT);

    const { items: foundItems } = warehouseTransfer;
    const {
      importWarehouseId, exportWarehouseId, items, note,
    } = data;

    if (importWarehouseId !== warehouseTransfer.importWarehouseId) {
      const warehouse = await this.categoriesRepository.getCategoryById(importWarehouseId, platformId);
      if (!warehouse || warehouse.categoryType !== CategoryType.warehouse) throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
      dataToUpdate.importWarehouseId = importWarehouseId;
    }

    if (exportWarehouseId !== warehouseTransfer.exportWarehouseId) {
      const warehouse = await this.categoriesRepository.getCategoryById(exportWarehouseId, platformId);
      if (!warehouse || warehouse.categoryType !== CategoryType.warehouse) throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
      dataToUpdate.exportWarehouseId = exportWarehouseId;
    }

    if (note) { dataToUpdate.note = note; }

    const { itemsToCreate, itemsToUpdate, itemsToDelete } = this.processUpsertItems(foundItems, items);

    const exportTypes = await this.categoriesRepository.getCategories(platformId, 'export_type');
    const exportType = exportTypes.find((type) => type.name === ExportTypeNames.WAREHOUSE_TRANSFER);

    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      const createdTransfer = await this.warehouseTransferRepository.update(platformId, id, dataToUpdate);

      if (itemsToCreate.length) {
        await this.warehouseTransferItemRepository.createMany(
          itemsToCreate.map((item) => ({
            ...item, platformId, creatorId, creatorName, requestId: id,
          })),
        );
      }
      if (itemsToUpdate.length) {
        await this.warehouseTransferItemRepository.updateMany(platformId, id, itemsToUpdate);
      }
      if (itemsToDelete.length) {
        await this.warehouseTransferItemRepository.deleteMany(platformId, id, itemsToDelete);
      }

      await this.exportRequestsService.createWithTransaction(creator, {
        typeId: exportType.id,
        warehouseId: exportWarehouseId,
        referenceCode: createdTransfer.code,
        items: items.map(({ itemLineId, ...rest }) => ({
          ...rest,
          lineItemId: itemLineId,
        })),
        note: createdTransfer.note,
      }, exportType.name);

      return createdTransfer;
    });
  }

  async updateDraft(creator: GetUserDto, id: number, data: UpdateWarehouseTransferParams) {
    const { platformId, id: creatorId, name: creatorName } = creator;
    const dataToUpdate: Prisma.WarehouseServiceWarehouseTransferUncheckedUpdateInput = {};
    const warehouseTransfer = await this.warehouseTransferRepository.findById(platformId, id, {
      items: true,
      importWarehouse: true,
      exportWarehouse: true,
    });

    if (!warehouseTransfer) throw new BaseException(Errors.WAREHOUSE.WAREHOUSE_TRANSFER_NOT_FOUND);
    if (warehouseTransfer.status !== WarehouseTransferStatus.DRAFT) throw new BaseException(Errors.DEFAULT);

    const { items: foundItems } = warehouseTransfer;
    const {
      importWarehouseId, exportWarehouseId, items, note,
    } = data;

    if (importWarehouseId !== warehouseTransfer.importWarehouseId) {
      const warehouse = await this.categoriesRepository.getCategoryById(importWarehouseId, platformId);
      if (!warehouse || warehouse.categoryType !== CategoryType.warehouse) throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
      dataToUpdate.importWarehouseId = importWarehouseId;
    }

    if (exportWarehouseId !== warehouseTransfer.exportWarehouseId) {
      const warehouse = await this.categoriesRepository.getCategoryById(exportWarehouseId, platformId);
      if (!warehouse || warehouse.categoryType !== CategoryType.warehouse) throw new BaseException(Errors.WAREHOUSE.CATEGORY_NOT_FOUND);
      dataToUpdate.exportWarehouseId = exportWarehouseId;
    }

    if (note) { dataToUpdate.note = note; }

    const { itemsToCreate, itemsToUpdate, itemsToDelete } = this.processUpsertItems(foundItems, items);

    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      let waTran;
      if (dataToUpdate.exportWarehouseId || dataToUpdate.importWarehouseId || dataToUpdate.note) {
        waTran = await this.warehouseTransferRepository.update(platformId, id, dataToUpdate);
      }
      if (itemsToCreate.length) {
        await this.warehouseTransferItemRepository.createMany(
          itemsToCreate.map((item) => ({
            ...item, platformId, creatorId, creatorName, requestId: id,
          })),
        );
      }
      if (itemsToUpdate.length) {
        await this.warehouseTransferItemRepository.updateMany(platformId, id, itemsToUpdate);
      }
      if (itemsToDelete.length) {
        await this.warehouseTransferItemRepository.deleteMany(platformId, id, itemsToDelete);
      }

      return waTran || warehouseTransfer;
    });
  }

  private processUpsertItems(oldItems: WarehouseServiceWarehouseTransferItem[], newItems: CreateWarehouseTransferItemParams[]) {
    const itemsToCreate = newItems.filter(
      (newItem) => !oldItems.some(
        (oldItem) => newItem.productId === oldItem.productId && newItem.itemLineId === oldItem.itemLineId,
      ),
    );

    const itemsToUpdate = newItems.filter(
      (newItem) => oldItems.some(
        (oldItem) => newItem.productId === oldItem.productId && newItem.itemLineId === oldItem.itemLineId && newItem.requestedQuantity !== oldItem.requestedQuantity,
      ),
    );

    const itemsToDelete = oldItems.filter(
      (oldItem) => !newItems.some(
        (newItem) => newItem.productId === oldItem.productId && newItem.itemLineId === oldItem.itemLineId,
      ),
    ).map((item) => item.id);

    return { itemsToCreate, itemsToUpdate, itemsToDelete };
  }
}
