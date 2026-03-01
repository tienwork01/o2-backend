import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable } from '@nestjs/common';
import {
  CategoryType,
  ImportRequestStatus,
  ImportTransactionStatus,
  WarehouseServiceBarcode, WarehouseServiceImportTransactionItem,
  Prisma,
  WarehouseServiceCategory,
  WarehouseServiceImportRequest,
  WarehouseServiceImportRequestItem,
  OrderType,
} from '@prisma/client';

import {
  COMMON_CONSTANT, DEFAULT_E_INVOICE_DELAY, Errors, ImportTypeNames,
} from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { generateCode, makePaginationResponse } from '@n-utils';
import { ClientGrpc } from '@nestjs/microservices';
import { FindOneRequest, FindOneResponse } from '@n-protos/gen/src/protos/product-services_pb';
import { firstValueFrom } from 'rxjs';
import { AddToOrderQueueRequest, GetOrderByCodeRequest, GetOrderByCodeResponse } from '@n-protos/gen/src/protos/order-services_pb';
import { ConfigService } from '@nestjs/config';
import { BarcodeStockService } from '../barcode-stocks/barcode-stock.service';
import { BarcodesRepository } from '../barcodes/barcodes.repository';
import { CategoriesRepository } from '../categories/categories.repository';
import { ImportRequestItemRepository } from '../import-request-items/import-request-item.repository';
import { ImportRequestRepository } from '../import-requests/import-request.repository';
import { ImportTransactionItemRepository } from '../import-transaction-items/import-transaction-item.repository';
import { ProductStockService } from '../product-stocks/product-stocks.service';
import { CreateImportTransactionParams } from './dto/create-import-transaction.dto';
import { FilterImportTransactionParams } from './dto/filter-import-transaction.dto';
import { UpdateImportTransactionParams } from './dto/update-import-transaction.dto';
import { ImportTransactionRepository } from './import-transaction.repository';
import { WarehouseTransferRepository } from '../warehouse-transfers/warehouse-transfer.repository';

type IUpdateQuantityValues =
  [platform_id: number, request_id: number, product_id: number, line_item_id: number, imported_quantity: number];

type ITotalRequestQuantity = {
  totalQuantity: number, // quantity will be exported
  totalRequestedQuantity: number,
  totalImportedQuantity: number,
};

type ValidatedTransactionItem = {
  barcodeId: number;
  itemLineId: number;
  quantity: number;
  productId: number;
};

type ImportRequest = WarehouseServiceImportRequest & { items: WarehouseServiceImportRequestItem[], type: WarehouseServiceCategory };

@Injectable()
export class ImportTransactionService {
  private productGrpcClient;

  private orderGrpcClient;

  private orderToInvoiceDelay: number;

  constructor(
    private readonly importTransactionRepository: ImportTransactionRepository,
    private readonly importRequestRepository: ImportRequestRepository,
    private readonly importRequestItemRepository: ImportRequestItemRepository,
    private readonly importTransactionItemRepository: ImportTransactionItemRepository,
    private readonly warehouseTransferRepository: WarehouseTransferRepository,
    private readonly categoryRepository: CategoriesRepository,
    private readonly barcodeRepository: BarcodesRepository,
    private readonly barcodeStockService: BarcodeStockService,
    private readonly productStockService: ProductStockService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly configService: ConfigService,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
  ) {
    this.orderToInvoiceDelay = Number(this.configService.get('app.orderToInvoiceDelay')) || DEFAULT_E_INVOICE_DELAY;
  }

  onModuleInit() {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
    this.orderGrpcClient = this.orderGrpc.getService('OrderServices');
  }

  async findAll(platformId: number, filter?: FilterImportTransactionParams) {
    const data = await this.importTransactionRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.importTransactionRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  /**
   * Create an importedQuantityValues array with each productId and itemLineId
   * appearing only once and quantity being the corresponding total quantity
   */
  private getImportedQuantityValues(platformId: number, requestId: number, totalQuantityByRequestItem: Map<string, ITotalRequestQuantity>): IUpdateQuantityValues[] {
    const importedQuantityValues: IUpdateQuantityValues[] = [];
    totalQuantityByRequestItem.forEach(({ totalQuantity }, key) => {
      const [productId, itemLineId] = key.toString().split('_');
      importedQuantityValues.push([platformId, requestId, Number(productId), Number(itemLineId), totalQuantity]);
    });
    return importedQuantityValues;
  }

  private getStockUpdateValues(validatedTransactionItems: ValidatedTransactionItem[]) {
    const barcodeIdGroups = new Map<number, number>();
    const productIdGroups = new Array<number>();
    validatedTransactionItems.forEach(({ barcodeId, productId, quantity }) => {
      barcodeIdGroups.set(barcodeId, (barcodeIdGroups.get(barcodeId) || 0) + quantity);
      productIdGroups.push(productId);
    });
    const uniqueBarcodeQuantityValues: { barcodeId: number, quantity: number }[] = Array.from(barcodeIdGroups.entries()).map(([barcodeId, quantity]) => ({ barcodeId, quantity }));
    return { uniqueBarcodeQuantityValues, productIdGroups, barcodeIdGroups: Array.from(barcodeIdGroups.keys()) };
  }

  async create(creatorUser: GetUserDto, data: CreateImportTransactionParams) {
    const { platformId, id: creatorId, name: creatorName } = creatorUser;
    const {
      transactionItems, requestId, stockZoneId, ...rest
    } = data;

    // Start validate
    const existedImportRequest = await this.importRequestRepository.findImportRequestById(platformId, requestId, {
      items: true,
      type: true,
    });
    if (!existedImportRequest) throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_FOUND);

    const stockZone = await this.categoryRepository.getCategoryById(stockZoneId, platformId);
    if (!stockZone || stockZone.categoryType !== CategoryType.stock_zone) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
    const stockZoneMetadata = stockZone.metadata as { warehouseId: number, isSaleArea: boolean };
    if (stockZoneMetadata.warehouseId !== existedImportRequest.warehouseId) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);

    // Check import request status
    if (
      existedImportRequest.status === ImportRequestStatus.CANCELED ||
      existedImportRequest.status === ImportRequestStatus.DONE
    ) throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_OPEN);

    if (!rest.code || rest.code.trim() === '') {
      const { IMPORT_TRANSACTION_CODE_PREFIX } = COMMON_CONSTANT;
      rest.code = generateCode(IMPORT_TRANSACTION_CODE_PREFIX);
    }
    const existedCode = await this.importTransactionRepository.findByCode(platformId, rest.code);
    if (existedCode) throw new BaseException(Errors.WAREHOUSE.IMPORT_TRANSACTION_CODE_ALREADY_EXIST);

    const { items: requestItems } = existedImportRequest;
    const { totalQuantityByRequestItem, validatedTransactionItems } = await this.processTransactionItems(transactionItems, requestItems, platformId);

    this.validateImportQuantities(totalQuantityByRequestItem);
    // End validate

    // Start transaction
    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      const imTran = await this.importTransactionRepository.createImportTransaction({
        platformId,
        requestId,
        stockZoneId,
        ...rest,
        creatorId,
        creatorName,
      }, validatedTransactionItems.map(({ productId, ...item }) => ({ ...item, platformId })));

      // update imported quantity in import request item
      const importedQuantityValues = this.getImportedQuantityValues(platformId, requestId, totalQuantityByRequestItem);
      await this.importRequestItemRepository.updateImportedQuantities(
        importedQuantityValues,
        'increment',
      );

      // Update stock
      const { uniqueBarcodeQuantityValues, productIdGroups, barcodeIdGroups } = this.getStockUpdateValues(validatedTransactionItems);
      await this.barcodeStockService.upsertMany({
        platformId,
        stockZoneId,
        warehouseId: existedImportRequest.warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'increment');
      await this.productStockService.upsertMany(
        platformId,
        existedImportRequest.warehouseId,
        barcodeIdGroups,
      );
      await this.productStockService.updatePhysicalQuantities({
        platformId,
        warehouseId: existedImportRequest.warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'increment');

      if (stockZoneMetadata.isSaleArea) {
        await this.productStockService.updateAvailableQuantityByProductIds(existedImportRequest.warehouseId, platformId, productIdGroups);
      }

      const interTransfer = existedImportRequest.type.name === ImportTypeNames.WAREHOUSE_TRANSFER
        ? { requestType: ImportTypeNames.WAREHOUSE_TRANSFER }
        : { requestType: existedImportRequest.type.name };

      // Update request status
      await this.importRequestRepository.updateStatusByRequestId(platformId, {
        requestId,
        requestItemCount: requestItems.length,
      }, interTransfer);

      if (existedImportRequest.referenceCode && existedImportRequest.referenceCode.startsWith(OrderType.SOR) && existedImportRequest.type.name === ImportTypeNames.RETURNED_ORDER) {
        const order = new GetOrderByCodeResponse(await firstValueFrom(this.orderGrpcClient.getOrderByCode(new GetOrderByCodeRequest({
          platformId,
          code: existedImportRequest.referenceCode,
        }))));

        if (!order) throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);

        const delayInMinutes = Number.isFinite(this.orderToInvoiceDelay) ? this.orderToInvoiceDelay : DEFAULT_E_INVOICE_DELAY;
        const runAtTimestamp = Date.now() + delayInMinutes * 60 * 1000;
        if (!Number.isFinite(runAtTimestamp)) throw new BaseException(Errors.DEFAULT);

        await firstValueFrom(this.orderGrpcClient.addToOrderQueue(new AddToOrderQueueRequest({
          platformId,
          orderId: order.id,
          type: 'prepareElectronicInvoice',
          runAt: (new Date(runAtTimestamp)).toISOString(),
        })));
      }

      return imTran;
    });
  }

  async createDraft(creatorUser: GetUserDto, data: CreateImportTransactionParams) {
    const { platformId, id: creatorId, name: creatorName } = creatorUser;
    const {
      transactionItems, requestId, stockZoneId, ...rest
    } = data;

    // Start validate
    const existedImportRequest = await this.importRequestRepository.findImportRequestById(platformId, requestId, {
      items: true,
      type: true,
    });
    if (!existedImportRequest) throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_FOUND);

    const stockZone = await this.categoryRepository.getCategoryById(stockZoneId, platformId);
    if (!stockZone || stockZone.categoryType !== CategoryType.stock_zone) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
    const stockZoneMetadata = stockZone.metadata as { warehouseId: number, isSaleArea: boolean };
    if (stockZoneMetadata.warehouseId !== existedImportRequest.warehouseId) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);

    // Check import request status
    if (
      existedImportRequest.status === ImportRequestStatus.CANCELED ||
      existedImportRequest.status === ImportRequestStatus.DONE
    ) throw new BaseException(Errors.WAREHOUSE.IMPORT_REQUEST_NOT_OPEN);

    if (!rest.code || rest.code.trim() === '') {
      const { IMPORT_TRANSACTION_CODE_PREFIX } = COMMON_CONSTANT;
      rest.code = generateCode(IMPORT_TRANSACTION_CODE_PREFIX);
    }
    const existedCode = await this.importTransactionRepository.findByCode(platformId, rest.code);
    if (existedCode) throw new BaseException(Errors.WAREHOUSE.IMPORT_TRANSACTION_CODE_ALREADY_EXIST);
    // End validate

    // Start transaction
    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => this.importTransactionRepository.createImportTransaction({
      platformId,
      requestId,
      stockZoneId,
      ...rest,
      creatorId,
      creatorName,
      status: ImportTransactionStatus.DRAFT,
    }, transactionItems.map((item) => ({
      ...item,
      platformId,
    }))));
  }

  private async processTransactionItems(transactionItems: any[], requestItems: any[], platformId: number) {
    // Fetch barcode information for all items in transactionItems
    const barcodeIds = transactionItems.map((item) => item.barcodeId);
    const barcodes = await this.barcodeRepository.getBarcodesByIds(platformId, barcodeIds);

    // Create a map of barcodeId to barcode object for easy lookup
    const barcodeMap = new Map(barcodes.map((barcode) => [barcode.id, barcode]));
    // Create a map of requestItemLineId to barcode object for easy lookup
    const requestItemMap = new Map(requestItems.map(({ lineItemId, ...rest }) => [lineItemId, rest]));

    // Calculate total quantity of each product in transactionItems
    const totalQuantityByRequestItem = new Map<string, ITotalRequestQuantity>(); // requestId -> total quantity
    const validatedTransactionItems = []; // have productId

    // Process each item in transactionItems
    transactionItems.forEach(({ barcodeId, itemLineId, quantity }) => {
      const barcode = barcodeMap.get(barcodeId);
      if (!barcode) throw new BaseException(Errors.WAREHOUSE.BARCODE_NOT_FOUND);

      const requestItem = requestItemMap.get(itemLineId);
      const { productId } = requestItem;
      const key = `${productId}_${itemLineId}`;

      const existingItem = totalQuantityByRequestItem.get(key);
      totalQuantityByRequestItem.set(key, {
        totalQuantity: (existingItem ? existingItem.totalQuantity : 0) + quantity,
        totalRequestedQuantity: requestItem.requestedQuantity,
        totalImportedQuantity: requestItem.importedQuantity,
      });

      validatedTransactionItems.push({
        barcodeId,
        itemLineId,
        quantity,
        productId,
      });
    });

    return { totalQuantityByRequestItem, validatedTransactionItems };
  }

  private validateImportQuantities(
    totalQuantityByRequestItem: Map<string, ITotalRequestQuantity>,
  ) {
    // Validate the total quantity of each item in the request
    totalQuantityByRequestItem.forEach((value) => {
      if (value.totalQuantity > value.totalRequestedQuantity - value.totalImportedQuantity) {
        throw new BaseException(Errors.WAREHOUSE.INSUFFICIENT_EXPORT_QUANTITY);
      }
    });
  }

  async export(platformId: number, filter?: FilterImportTransactionParams) {
    return this.importTransactionRepository.export(
      platformId,
      filter,
    );
  }

  async deleteImportTransactionById(platformId: number, id: number) {
    const exportTransaction = await this.importTransactionRepository.findById(platformId, id, {
      items: true,
      importRequest: true,
    });

    if (!exportTransaction) throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_NOT_FOUND);

    await this.barcodeStockService.upsertMany({
      platformId,
      stockZoneId: exportTransaction.stockZoneId,
      warehouseId: exportTransaction.importRequest.warehouseId,
      items: exportTransaction.items.map((i) => ({
        barcodeId: i.barcodeId,
        quantity: i.quantity,
      })),
    }, 'decrement');

    return this.importTransactionRepository.deleteById(platformId, id);
  }

  async cancel(platformId: number, id: number) {
    const importTransaction = await this.importTransactionRepository.findById(platformId, id);
    if (!importTransaction) throw new BaseException(Errors.WAREHOUSE.IMPORT_TRANSACTION_NOT_FOUND);
    if (importTransaction.status !== ImportTransactionStatus.DRAFT) throw new BaseException(Errors.WAREHOUSE.IMPORT_TRANSACTION_CANNOT_CANCEL);

    return this.importTransactionRepository.cancel(platformId, importTransaction.id);
  }

  async cancelDraftImportTransaction(platformId: number, requestId: number) {
    return this.importTransactionRepository.cancelDraftImportTransaction(platformId, requestId);
  }

  async findOne(id: number, platformId: number) {
    const importTransaction = await this.importTransactionRepository.findById(platformId, id, {
      items: {
        select: {
          id: true,
          itemLineId: true,
          quantity: true,
          barcodeId: true,
          barcode: true,
        },
      },
      stockZone: {
        select: {
          id: true,
          name: true,
          color: true,
        },
      },

      importRequest: {
        select: {
          id: true,
          code: true,
          referenceCode: true,
          type: {
            select: {
              name: true,
            },
          },
          warehouseId: true,
          warehouse: {
            select: {
              id: true,
              name: true,
              color: true,
              address: true,
            },
          },
        },
      },
    });
    // If importTransaction is not found, return null
    if (!importTransaction) {
      return null;
    }

    const warehouseTransfer = importTransaction.importRequest?.referenceCode
      ? await this.warehouseTransferRepository
        .findByCode(platformId, importTransaction.importRequest.referenceCode)
      : null;

    const importRequestItems = await this.importRequestItemRepository.findByRequestId(importTransaction.requestId, platformId);

    const { items: transactionItems, ...rest } = importTransaction;
    // Fetch request items with aggregated quantities
    const requestItems = await Promise.all(importRequestItems?.map(async (item) => {
      const foundTransactionItems = transactionItems.filter((
        transactionItem: WarehouseServiceImportTransactionItem & { barcode: WarehouseServiceBarcode },
      ) => transactionItem.barcode?.productId === item.productId);

      const findProductRequest = new FindOneRequest({
        platformId,
        id: item.productId,
      });

      const findProduct = this.productGrpcClient.findOne(findProductRequest);

      const findProductResponse = new FindOneResponse(await firstValueFrom(findProduct));

      return {
        ...item,
        group: findProductResponse.product?.group,
        quantity: foundTransactionItems.reduce((total, { quantity }) => total + quantity, 0),
        transactionItems: foundTransactionItems.map(({ itemLineId, quantity, barcode: barcodeItem }:
          WarehouseServiceImportTransactionItem & { barcode: WarehouseServiceBarcode }) =>
        ({
          ...barcodeItem,
          itemLineId,
          quantity,
        })),
      };
    }));

    return {
      ...rest,
      requestItems,
      exportWarehouseId: warehouseTransfer?.exportWarehouseId,
      exportWarehouseName: warehouseTransfer?.exportWarehouse?.name,
      exportWarehouseAddress: warehouseTransfer?.exportWarehouse?.address,
    };
  }

  private removeProductId<T extends object>(item: T): Omit<T, 'productId'> {
    const { productId, ...rest } = item as any;
    return rest;
  }

  private processUpsertTransactionItems(oldItems: WarehouseServiceImportTransactionItem[], newItems: Omit<ValidatedTransactionItem, 'productId'>[]) {
    const itemsToCreate = newItems.filter(
      (newItem) => !oldItems.some(
        (oldItem) => newItem.barcodeId === oldItem.barcodeId && newItem.itemLineId === oldItem.itemLineId,
      ),
    ).map(this.removeProductId);

    const itemsToUpdate = newItems.filter(
      (newItem) => oldItems.some(
        (oldItem) => newItem.barcodeId === oldItem.barcodeId && newItem.itemLineId === oldItem.itemLineId && newItem.quantity !== oldItem.quantity,
      ),
    ).map(this.removeProductId);

    const itemsToDelete = oldItems.filter(
      (oldItem) => !newItems.some(
        (newItem) => newItem.barcodeId === oldItem.barcodeId && newItem.itemLineId === oldItem.itemLineId,
      ),
    ).map((item) => item.id);

    return { itemsToCreate, itemsToUpdate, itemsToDelete };
  }

  async update(platformId: number, id: number, data: UpdateImportTransactionParams) {
    const dataToUpdate: Prisma.WarehouseServiceImportTransactionUncheckedUpdateInput = {
      status: ImportTransactionStatus.DONE,
    };
    const importTransaction = await this.importTransactionRepository.findById(platformId, id, {
      items: true,
      importRequest: {
        include: { items: true, type: true },
      },
    });

    if (!importTransaction) throw new BaseException(Errors.WAREHOUSE.IMPORT_TRANSACTION_NOT_FOUND);
    if (importTransaction.status !== ImportTransactionStatus.DRAFT) throw new BaseException(Errors.DEFAULT);

    const { items: foundTransactionItems } = importTransaction;
    const existedImportRequest = importTransaction.importRequest as ImportRequest;
    const { stockZoneId, transactionItems, note } = data;
    const { items: requestItems, id: requestId, warehouseId } = existedImportRequest as ImportRequest;

    if (stockZoneId !== importTransaction.stockZoneId) {
      const stockZone = await this.categoryRepository.getCategoryById(stockZoneId, platformId);
      if (!stockZone || stockZone.categoryType !== CategoryType.stock_zone) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
      const warehouseMetadata = stockZone.metadata as { warehouseId: number, isSaleArea: boolean };
      if (warehouseMetadata.warehouseId !== warehouseId) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
      dataToUpdate.stockZoneId = stockZoneId;
    }

    if (note) { dataToUpdate.note = note; }

    const { validatedTransactionItems, totalQuantityByRequestItem } =
      await this.processTransactionItems(transactionItems, requestItems, platformId);

    this.validateImportQuantities(totalQuantityByRequestItem);
    const { itemsToCreate, itemsToUpdate, itemsToDelete } = this.processUpsertTransactionItems(foundTransactionItems, validatedTransactionItems);

    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      const imTran = await this.importTransactionRepository.update(platformId, id, dataToUpdate);

      if (itemsToCreate.length) {
        await this.importTransactionItemRepository.createMany(itemsToCreate.map((item) => ({ ...item, platformId, transactionId: id })));
      }
      if (itemsToUpdate.length) {
        await this.importTransactionItemRepository.updateMany(platformId, id, itemsToUpdate);
      }
      if (itemsToDelete.length) {
        await this.importTransactionItemRepository.deleteMany(platformId, id, itemsToDelete);
      }

      const importedQuantityValues = this.getImportedQuantityValues(platformId, existedImportRequest.id, totalQuantityByRequestItem);
      await this.importRequestItemRepository.updateImportedQuantities(importedQuantityValues, 'increment');

      const { uniqueBarcodeQuantityValues, productIdGroups, barcodeIdGroups } = this.getStockUpdateValues(validatedTransactionItems);
      await this.barcodeStockService.upsertMany({
        platformId,
        stockZoneId,
        warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'increment');
      await this.productStockService.upsertMany(
        platformId,
        existedImportRequest.warehouseId,
        barcodeIdGroups,
      );
      await this.productStockService.updatePhysicalQuantities({
        platformId,
        warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'increment');

      await this.productStockService.updateAvailableQuantityByProductIds(warehouseId, platformId, productIdGroups);

      const interTransfer = existedImportRequest.type.name === ImportTypeNames.WAREHOUSE_TRANSFER
        ? { requestType: ImportTypeNames.WAREHOUSE_TRANSFER, items: requestItems }
        : { requestType: existedImportRequest.type.name };

      await this.importRequestRepository.updateStatusByRequestId(platformId, {
        requestId,
        requestItemCount: requestItems.length,
      }, interTransfer);

      if (existedImportRequest.referenceCode && existedImportRequest.type.name === ImportTypeNames.RETURNED_ORDER) {
        const order = new GetOrderByCodeResponse(await firstValueFrom(this.orderGrpcClient.getOrderByCode(new GetOrderByCodeRequest({
          platformId,
          code: existedImportRequest.referenceCode,
        }))));

        if (!order) throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);

        const delayInMinutes = Number.isFinite(this.orderToInvoiceDelay) ? this.orderToInvoiceDelay : DEFAULT_E_INVOICE_DELAY;
        const runAtTimestamp = Date.now() + delayInMinutes * 60 * 1000;
        if (!Number.isFinite(runAtTimestamp)) throw new BaseException(Errors.DEFAULT);

        await firstValueFrom(this.orderGrpcClient.addToOrderQueue(new AddToOrderQueueRequest({
          platformId,
          orderId: order.id,
          type: 'prepareElectronicInvoice',
          runAt: (new Date(runAtTimestamp)).toISOString(),
        })));
      }

      return imTran || importTransaction;
    });
  }

  async updateDraft(platformId: number, id: number, data: UpdateImportTransactionParams) {
    const dataToUpdate: Prisma.WarehouseServiceImportTransactionUncheckedUpdateInput = {};
    const importTransaction = await this.importTransactionRepository.findById(platformId, id, {
      items: true,
      importRequest: {
        include: { items: true, type: true },
      },
    });

    if (!importTransaction) throw new BaseException(Errors.WAREHOUSE.IMPORT_TRANSACTION_NOT_FOUND);
    if (importTransaction.status !== ImportTransactionStatus.DRAFT) throw new BaseException(Errors.DEFAULT);

    const { items: foundTransactionItems } = importTransaction;
    const existedImportRequest = importTransaction.importRequest as ImportRequest;
    const { stockZoneId, transactionItems, note } = data;
    const { warehouseId } = existedImportRequest as ImportRequest;

    if (stockZoneId !== importTransaction.stockZoneId) {
      const stockZone = await this.categoryRepository.getCategoryById(stockZoneId, platformId);
      if (!stockZone || stockZone.categoryType !== CategoryType.stock_zone) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
      const warehouseMetadata = stockZone.metadata as { warehouseId: number, isSaleArea: boolean };
      if (warehouseMetadata.warehouseId !== warehouseId) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
      dataToUpdate.stockZoneId = stockZoneId;
    }
    if (note) { dataToUpdate.note = note; }

    const { itemsToCreate, itemsToUpdate, itemsToDelete } = this.processUpsertTransactionItems(foundTransactionItems, transactionItems);

    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      let imTran;
      if (dataToUpdate.stockZoneId || dataToUpdate.note) {
        imTran = await this.importTransactionRepository.update(platformId, id, dataToUpdate);
      }
      if (itemsToCreate.length) {
        await this.importTransactionItemRepository.createMany(itemsToCreate.map((item) => ({ ...item, platformId, transactionId: id })));
      }
      if (itemsToUpdate.length) {
        await this.importTransactionItemRepository.updateMany(platformId, id, itemsToUpdate);
      }
      if (itemsToDelete.length) {
        await this.importTransactionItemRepository.deleteMany(platformId, id, itemsToDelete);
      }

      return imTran || importTransaction;
    });
  }
}
