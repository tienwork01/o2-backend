import {
  COMMON_CONSTANT, DEFAULT_E_INVOICE_DELAY, Errors, ExportTypeNames,
} from '@n-constants';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  CategoryType,
  ExportRequestStatus,
  ExportTransactionStatus,
  OrderType,
  Prisma,
  WarehouseServiceBarcode,
  WarehouseServiceBarcodeStock,
  WarehouseServiceCategory,
  WarehouseServiceExportRequest,
  WarehouseServiceExportRequestItem,
  WarehouseServiceExportTransactionItem,
} from '@prisma/client';
import { firstValueFrom } from 'rxjs';

import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import {
  AddToOrderQueueRequest, CreateOrderBarcodesRequest, GetOrderByCodeRequest, GetOrderByCodeResponse,
} from '@n-protos/gen/src/protos/order-services_pb';
import { GetListProductByIdsRequest, GetListProductByIdsResponse } from '@n-protos/gen/src/protos/product-services_pb';
import { generateCode, makePaginationResponse } from '@n-utils';
import { ClientGrpc } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { BarcodeStockRepository } from '../barcode-stocks/barcode-stock.repository';
import { BarcodeStockService } from '../barcode-stocks/barcode-stock.service';
import { CategoriesRepository } from '../categories/categories.repository';
import { ExportRequestItemRepository } from '../export-request-items/export-request-items.repository';
import { ExportRequestsRepository } from '../export-requests/export-requests.repository';
import { ExportTransactionItemRepository } from '../export-transaction-items/export-transaction-item.repository';
import { ProductStockService } from '../product-stocks/product-stocks.service';
import { WarehouseTransferRepository } from '../warehouse-transfers/warehouse-transfer.repository';
import { CreateExportTransactionParams } from './dtos/create-export-transaction.dto';
import { FilterExportTransactionsParams } from './dtos/filter-export-transactions.dto';
import { UpdateExportTransactionParams } from './dtos/update-export-transaction.dto';
import { ExportTransactionsRepository } from './export-transactions.repository';

type IUpdateQuantityValues =
  [platform_id: number, request_id: number, product_id: number, line_item_id: number, exported_quantity: number];

type ITotalRequestQuantity = {
  totalQuantity: number, // quantity will be exported
  totalRequestedQuantity: number,
  totalExportedQuantity: number,
};

type ITotalBarcodeQuantity = {
  totalQuantity: number, // current quantity
  totalRequestQuantity: number, // quantity will be exported
};

type ValidatedTransactionItem = {
  barcodeId: number;
  itemLineId: number;
  quantity: number;
  productId: number;
};

type TransactionItem = WarehouseServiceExportTransactionItem & { barcode: WarehouseServiceBarcode & { barcodeStock: WarehouseServiceBarcodeStock[] } };

type ExportRequest = WarehouseServiceExportRequest & { warehouseExportRequestItems: WarehouseServiceExportRequestItem[], type: WarehouseServiceCategory };

@Injectable()
export class ExportTransactionsService implements OnModuleInit {
  private orderGrpcClient;

  private productGrpcClient;

  private orderToInvoiceDelay: number;

  constructor(
    private readonly exportTransactionsRepository: ExportTransactionsRepository,
    private readonly exportRequestsRepository: ExportRequestsRepository,
    private readonly exportRequestItemRepository: ExportRequestItemRepository,
    private readonly categoryRepository: CategoriesRepository,
    private readonly barcodeStockRepository: BarcodeStockRepository,
    private readonly barcodeStockService: BarcodeStockService,
    private readonly productStockService: ProductStockService,
    private readonly exportTransactionItemRepository: ExportTransactionItemRepository,
    private readonly warehouseTransferRepository: WarehouseTransferRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly configService: ConfigService,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.orderGrpcClient = this.orderGrpc.getService('OrderServices');
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
    this.orderToInvoiceDelay = Number(this.configService.get('app.orderToInvoiceDelay')) || DEFAULT_E_INVOICE_DELAY;
  }

  async findExportTransactions(platformId: number, filter: FilterExportTransactionsParams) {
    filter.page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;

    const data = await this.exportTransactionsRepository.findExportTransactions(
      platformId,
      filter,
    );

    const { count } = await this.exportTransactionsRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async exportExportTransactions(platformId: number, filter: FilterExportTransactionsParams) {
    return this.exportTransactionsRepository.export(
      platformId,
      filter,
    );
  }

  async createExportTransaction(creatorUser: GetUserDto, body: CreateExportTransactionParams) {
    const { platformId, id: creatorId, name: creatorName } = creatorUser;
    const {
      transactionItems, requestId, stockZoneId, ...rest
    } = body;

    // Check export-request existence
    const existedExportRequest = await this.exportRequestsRepository.findExportRequestById(platformId, requestId, {
      warehouseExportRequestItems: true,
      type: true,
      warehouseExportTransactions: {
        where: {
          status: ExportTransactionStatus.DONE,
        },
        select: {
          id: true,
        },
      },
    });
    if (!existedExportRequest) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_NOT_FOUND);

    const stockZone = await this.categoryRepository.getCategoryById(stockZoneId, platformId);
    if (!stockZone || stockZone.categoryType !== CategoryType.stock_zone) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
    const warehouseMetadata = stockZone.metadata as { warehouseId: number, isSaleArea: boolean };
    if (warehouseMetadata.warehouseId !== existedExportRequest.warehouseId) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);

    // Check export-request status
    const { status, warehouseExportRequestItems: requestItems } = existedExportRequest;
    if (status === ExportRequestStatus.CANCELED || status === ExportRequestStatus.DONE) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_STATUS_NOT_OPEN);

    // Generate or validate export transaction code
    if (!rest.code || rest.code.trim() === '') {
      const { EXPORT_TRANSACTION_CODE_PREFIX } = COMMON_CONSTANT;
      rest.code = generateCode(EXPORT_TRANSACTION_CODE_PREFIX);
    }
    const existedCode = await this.exportTransactionsRepository.findByCode(platformId, rest.code);
    if (existedCode) throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_CODE_EXISTED);

    const { validatedTransactionItems, totalQuantityByBarcode, totalQuantityByRequestItem } =
      await this.processTransactionItems(transactionItems, requestItems, platformId, existedExportRequest.warehouseId, stockZoneId);

    this.validateExportQuantities(totalQuantityByBarcode, totalQuantityByRequestItem);

    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 20000,
    }, async () => {
      const exportTransactionItems = validatedTransactionItems.map(({ productId, ...item }) => ({ ...item, platformId }));
      const exTran = await this.exportTransactionsRepository.createExportTransaction({
        platformId,
        requestId,
        stockZoneId,
        ...rest,
        creatorId,
        creatorName,
      }, exportTransactionItems);

      const exportedQuantityValues = this.getExportedQuantityValues(platformId, requestId, totalQuantityByRequestItem);
      await this.exportRequestItemRepository.updateExportedQuantities(exportedQuantityValues, 'increment');

      const { uniqueBarcodeQuantityValues, productIdGroups } = this.getStockUpdateValues(validatedTransactionItems);
      await this.barcodeStockService.upsertMany({
        platformId,
        stockZoneId,
        warehouseId: existedExportRequest.warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'decrement');
      await this.productStockService.updatePhysicalQuantities({
        platformId,
        warehouseId: existedExportRequest.warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'decrement');

      await this.productStockService.updateAvailableQuantityByProductIds(existedExportRequest.warehouseId, platformId, productIdGroups);

      const interTransfer = existedExportRequest.type.name === ExportTypeNames.WAREHOUSE_TRANSFER
        ? {
          requestType: ExportTypeNames.WAREHOUSE_TRANSFER,
          items: requestItems
            .filter((item) => !!totalQuantityByRequestItem.get(`${item.productId}_${item.lineItemId}`))
            .map((item) => ({
              productId: item.productId,
              productName: item.productName,
              sku: item.sku,
              uomId: item.uomId,
              uomName: item.uomName,
              lineItemId: item.lineItemId,
              requestedQuantity: totalQuantityByRequestItem.get(`${item.productId}_${item.lineItemId}`)?.totalQuantity,
            })),
        }
        : { requestType: existedExportRequest.type.name };

      const requestStatus = await this.exportRequestsRepository.updateStatusByRequestId(platformId, {
        requestId,
        requestItemCount: requestItems.length,
      }, interTransfer, exportTransactionItems);

      if (requestStatus === ExportRequestStatus.PARTIAL_OPEN) {
        const { EXPORT_TRANSACTION_CODE_PREFIX } = COMMON_CONSTANT;
        const code = generateCode(EXPORT_TRANSACTION_CODE_PREFIX);

        await this.exportTransactionsRepository.createExportTransaction({
          platformId,
          code,
          requestId,
          stockZoneId,
          creatorId,
          creatorName,
          status: ExportTransactionStatus.DRAFT,
          note: rest.note,
        }, []);
      }

      // Create Order Barcode
      if (
        existedExportRequest.referenceCode &&
        existedExportRequest.referenceCode.startsWith(OrderType.SO) &&
        existedExportRequest.type.name === ExportTypeNames.SALES_ORDER
      ) {
        const createOrderBarcodesBody = new CreateOrderBarcodesRequest({
          platformId,
          orderCode: existedExportRequest.referenceCode,
          isFirst: !existedExportRequest?.warehouseExportTransactions?.length,
          barcodes: exportTransactionItems.map((item) => ({
            itemLineId: item.itemLineId,
            barcodeId: item.barcodeId,
            quantity: item.quantity,
          })),
        });

        const createOrderBarcodes = this.orderGrpcClient.createOrderBarcodes(createOrderBarcodesBody);

        try {
          await firstValueFrom(createOrderBarcodes);
        } catch (error) {
          throw new BaseException(Errors.WAREHOUSE.CREATE_ORDER_BARCODE_FAILED);
        }
      }

      if (existedExportRequest.referenceCode && existedExportRequest.referenceCode.startsWith(OrderType.SO) && existedExportRequest.type.name === ExportTypeNames.SALES_ORDER) {
        const order = new GetOrderByCodeResponse(await firstValueFrom(this.orderGrpcClient.getOrderByCode(new GetOrderByCodeRequest({
          platformId,
          code: existedExportRequest.referenceCode,
        }))));

        if (!order) throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);

        // Add to order queue
        const delayInMinutes = Number.isFinite(this.orderToInvoiceDelay) ? this.orderToInvoiceDelay : 0;
        const runAtTimestamp = Date.now() + delayInMinutes * 60 * 1000;

        if (!Number.isFinite(runAtTimestamp)) {
          // Invalid order to invoice delay configuration
          throw new BaseException(Errors.DEFAULT);
        }

        await firstValueFrom(this.orderGrpcClient.addToOrderQueue(new AddToOrderQueueRequest({
          platformId,
          orderId: order.id,
          type: 'prepareElectronicInvoice',
          runAt: new Date(runAtTimestamp).toISOString(),
        })));
      }

      return exTran;
    });
  }

  private getExportedQuantityValues(platformId: number, requestId: number, totalQuantityByRequestItem: Map<string, ITotalRequestQuantity>): IUpdateQuantityValues[] {
    const exportedQuantityValues: IUpdateQuantityValues[] = [];
    totalQuantityByRequestItem.forEach(({ totalQuantity }, key) => {
      const [productId, itemLineId] = key.toString().split('_');
      exportedQuantityValues.push([platformId, requestId, Number(productId), Number(itemLineId), totalQuantity]);
    });
    return exportedQuantityValues;
  }

  private getStockUpdateValues(validatedTransactionItems: ValidatedTransactionItem[]) {
    const barcodeIdGroups = new Map<number, number>();
    const productIdGroups = new Array<number>();
    validatedTransactionItems.forEach(({ barcodeId, productId, quantity }) => {
      barcodeIdGroups.set(barcodeId, (barcodeIdGroups.get(barcodeId) || 0) + quantity);
      productIdGroups.push(productId);
    });
    const uniqueBarcodeQuantityValues: { barcodeId: number, quantity: number }[] = Array.from(barcodeIdGroups.entries()).map(([barcodeId, quantity]) => ({ barcodeId, quantity }));
    return { uniqueBarcodeQuantityValues, productIdGroups };
  }

  private async processTransactionItems(transactionItems: any[], requestItems: any[], platformId: number, warehouseId: number, stockZoneId: number) {
    const barcodeIds = transactionItems.map(({ barcodeId }) => barcodeId);
    const barcodeStocks = await this.barcodeStockRepository.getByWarehouseIdAndStockZoneIdAndBarcodeIds(
      platformId,
      warehouseId,
      stockZoneId,
      barcodeIds,
    );
    const barcodeStockMap = new Map(barcodeStocks.map(({ barcodeId, quantity }) => [barcodeId, { quantity }]));
    const requestItemMap = new Map(requestItems.map(({ lineItemId, ...rest }) => [lineItemId, rest]));

    const totalQuantityByBarcode = new Map<number, ITotalBarcodeQuantity>();
    const totalQuantityByRequestItem = new Map<string, ITotalRequestQuantity>();
    const validatedTransactionItems: ValidatedTransactionItem[] = [];

    transactionItems.forEach(({ barcodeId, itemLineId, quantity }) => {
      const barcodeStock = barcodeStockMap.get(barcodeId);
      if (!barcodeStock) throw new BaseException(Errors.WAREHOUSE.INSUFFICIENT_EXPORT_QUANTITY);

      const requestItem = requestItemMap.get(itemLineId);

      const { productId } = requestItem;
      const key = `${productId}_${itemLineId}`;

      totalQuantityByBarcode.set(barcodeId, {
        totalQuantity: barcodeStock.quantity,
        totalRequestQuantity: (totalQuantityByBarcode.get(barcodeId)?.totalRequestQuantity || 0) + quantity,
      });

      totalQuantityByRequestItem.set(key, {
        totalQuantity: (totalQuantityByRequestItem.get(key)?.totalQuantity || 0) + quantity,
        totalRequestedQuantity: requestItem.requestedQuantity,
        totalExportedQuantity: requestItem.exportedQuantity,
      });

      validatedTransactionItems.push({
        barcodeId, itemLineId, quantity, productId,
      });
    });

    return { totalQuantityByBarcode, totalQuantityByRequestItem, validatedTransactionItems };
  }

  private validateExportQuantities(totalQuantityByBarcode: Map<number, ITotalBarcodeQuantity>, totalQuantityByRequestItem: Map<string, ITotalRequestQuantity>) {
    totalQuantityByBarcode.forEach((value) => {
      if (value.totalRequestQuantity > value.totalQuantity) {
        throw new BaseException(Errors.WAREHOUSE.INSUFFICIENT_EXPORT_QUANTITY);
      }
    });

    totalQuantityByRequestItem.forEach((value) => {
      if (value.totalQuantity > value.totalRequestedQuantity - value.totalExportedQuantity) {
        throw new BaseException(Errors.WAREHOUSE.INSUFFICIENT_EXPORT_QUANTITY);
      }
    });
  }

  async createDraftExportTransaction(creatorUser: GetUserDto, body: CreateExportTransactionParams) {
    const { platformId, id: creatorId, name: creatorName } = creatorUser;
    const {
      requestId, stockZoneId, transactionItems, ...rest
    } = body;

    // Check export-request existence
    const existedExportRequest = await this.exportRequestsRepository.findExportRequestById(platformId, requestId, {
      warehouseExportRequestItems: false,
      type: true,
    });
    if (!existedExportRequest) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_NOT_FOUND);

    const stockZone = await this.categoryRepository.getCategoryById(stockZoneId, platformId);
    if (!stockZone || stockZone.categoryType !== CategoryType.stock_zone) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
    const warehouseMetadata = stockZone.metadata as { warehouseId: number, isSaleArea: boolean };
    if (warehouseMetadata.warehouseId !== existedExportRequest.warehouseId) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);

    // Check export-request status
    if (
      existedExportRequest.status === ExportRequestStatus.CANCELED ||
      existedExportRequest.status === ExportRequestStatus.DONE
    ) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_STATUS_NOT_OPEN);

    // Generate export transaction code
    if (!rest.code || rest.code.trim() === '') {
      const { EXPORT_TRANSACTION_CODE_PREFIX } = COMMON_CONSTANT;
      rest.code = generateCode(EXPORT_TRANSACTION_CODE_PREFIX);
    }
    const existedCode = await this.exportTransactionsRepository.findByCode(platformId, rest.code);
    if (existedCode) throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_CODE_EXISTED);

    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => this.exportTransactionsRepository.createExportTransaction({
      platformId,
      requestId,
      stockZoneId,
      ...rest,
      creatorId,
      creatorName,
      status: ExportTransactionStatus.DRAFT,
    }, transactionItems.map((item) => ({
      ...item,
      platformId,
    }))));
  }

  async cancelExportTransaction(platformId: number, id: number) {
    const exportTransaction = await this.exportTransactionsRepository.findExportTransactionById(platformId, id);

    if (!exportTransaction) throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_NOT_FOUND);

    if (exportTransaction.status !== ExportTransactionStatus.DRAFT) throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_CANNOT_CANCEL);

    return this.exportTransactionsRepository.cancelExportTransaction(platformId, id);
  }

  async cancelDraftExportTransactions(platformId: number, exportRequestId: number) {
    return this.exportTransactionsRepository.cancelDraftExportTransaction(platformId, exportRequestId);
  }

  async deleteExportTransactionById(platformId: number, id: number) {
    const exportTransaction = await this.exportTransactionsRepository.findExportTransactionById(platformId, id);

    if (!exportTransaction) throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_NOT_FOUND);

    await this.barcodeStockService.upsertMany({
      platformId,
      stockZoneId: exportTransaction.stockZoneId,
      warehouseId: exportTransaction.request.warehouseId,
      items: exportTransaction.warehouseServiceExportTransactionItems.map((i) => ({
        barcodeId: i.barcodeId,
        quantity: i.quantity,
      })),
    }, 'increment');

    return this.exportTransactionsRepository.deleteExportTransactionById(platformId, id);
  }

  async findOne(id: number, platformId: number) {
    const exportTransaction = await this.exportTransactionsRepository.findExportTransactionById(platformId, id, {
      warehouseServiceExportTransactionItems: {
        select: {
          id: true,
          itemLineId: true,
          quantity: true,
          barcodeId: true,
          barcode: {
            select: {
              id: true,
              barcode: true,
              lotNumber: true,
              expDate: true,
              productId: true,
              barcodeStock: {
                select: {
                  id: true,
                  stockZoneId: true,
                  warehouseId: true,
                  quantity: true,
                },
              },
            },
          },
        },
      },
      stockZone: {
        select: {
          id: true,
          name: true,
          color: true,
        },
      },
      request: {
        select: {
          id: true,
          code: true,
          referenceCode: true,
          warehouseId: true,
          type: {
            select: {
              name: true,
            },
          },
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
    // If exportTransaction is not found, return null
    if (!exportTransaction) {
      return null;
    }

    const warehouseTransfer = exportTransaction.request?.referenceCode ? await this.warehouseTransferRepository.findByCode(platformId, exportTransaction.request.referenceCode) : null;

    const { warehouseServiceExportTransactionItems: transactionItems, ...rest } = exportTransaction;
    const { stockZoneId } = rest;
    const { warehouseId } = rest.request;

    const exportRequestItems = await this.exportRequestItemRepository.findByRequestId(rest.request.id, platformId);

    const findProductRequest = new GetListProductByIdsRequest({
      platformId,
      ids: exportRequestItems.map((i) => i.productId),
    });

    const findProduct = this.productGrpcClient.getListProductByIds(findProductRequest);

    const { products } = new GetListProductByIdsResponse(await firstValueFrom(findProduct));

    const requestItems = await Promise.all(
      exportRequestItems.map(async (item) => {
        const foundTransactionItems = transactionItems.filter(
          (transactionItem: TransactionItem) => transactionItem.barcode.productId === item.productId && transactionItem.itemLineId === item.lineItemId,
        );

        const transactionItemsWithStock = await Promise.all(
          foundTransactionItems.map(async ({ itemLineId, quantity, barcode }: TransactionItem) => ({
            id: barcode.id,
            itemLineId,
            quantity,
            barcode: barcode.barcode,
            lotNumber: barcode.lotNumber,
            expDate: barcode.expDate,
            stockQuantity: (await barcode.barcodeStock.find(
              (stock) => stock.warehouseId === warehouseId && stock.stockZoneId === stockZoneId,
            ))?.quantity ?? 0,
          })),
        );

        const findProductResponse = products.find((p) => p.id === item.productId);

        return {
          ...item,
          group: findProductResponse?.group,
          quantity: foundTransactionItems.reduce((total, { quantity }) => total + quantity, 0),
          transactionItems: transactionItemsWithStock,
        };
      }),
    );

    return {
      ...rest,
      requestItems,
      importWarehouseId: warehouseTransfer?.importWarehouseId,
      importWarehouseName: warehouseTransfer?.importWarehouse?.name,
      importWarehouseAddress: warehouseTransfer?.importWarehouse?.address,
    };
  }

  private processUpsertTransactionItems(oldItems: WarehouseServiceExportTransactionItem[], newItems: Omit<ValidatedTransactionItem, 'productId'>[]) {
    const itemsToCreate = newItems.filter(
      (newItem) => !oldItems.some(
        (oldItem) => newItem.barcodeId === oldItem.barcodeId && newItem.itemLineId === oldItem.itemLineId,
      ),
    ).map((item) => ({
      itemLineId: item.itemLineId,
      barcodeId: item.barcodeId,
      quantity: item.quantity,
    }));

    const itemsToUpdate = newItems.filter(
      (newItem) => oldItems.some(
        (oldItem) => newItem.barcodeId === oldItem.barcodeId && newItem.itemLineId === oldItem.itemLineId && newItem.quantity !== oldItem.quantity,
      ),
    );

    const itemsToDelete = oldItems.filter(
      (oldItem) => !newItems.some(
        (newItem) => newItem.barcodeId === oldItem.barcodeId && newItem.itemLineId === oldItem.itemLineId,
      ),
    ).map((item) => item.id);

    return { itemsToCreate, itemsToUpdate, itemsToDelete };
  }

  async updateExportTransaction(creatorUser: GetUserDto, id: number, data: UpdateExportTransactionParams) {
    const { platformId, id: creatorId, name: creatorName } = creatorUser;
    const dataToUpdate: Prisma.WarehouseServiceExportTransactionUncheckedUpdateInput = {
      status: ExportTransactionStatus.DONE,
    };
    const exportTransaction = await this.exportTransactionsRepository.findExportTransactionById(platformId, id, {
      warehouseServiceExportTransactionItems: true,
      request: {
        include: { warehouseExportRequestItems: true, type: true },
      },
    });

    if (!exportTransaction) throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_NOT_FOUND);
    if (exportTransaction.status !== ExportTransactionStatus.DRAFT) throw new BaseException(Errors.DEFAULT);

    const { warehouseServiceExportTransactionItems: foundTransactionItems } = exportTransaction;
    const existedExportRequest = exportTransaction.request as ExportRequest;
    const { stockZoneId, transactionItems, note } = data;
    const { warehouseExportRequestItems: requestItems, id: requestId, warehouseId } = existedExportRequest as ExportRequest;

    if (stockZoneId !== exportTransaction.stockZoneId) {
      const stockZone = await this.categoryRepository.getCategoryById(stockZoneId, platformId);
      if (!stockZone || stockZone.categoryType !== CategoryType.stock_zone) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
      const warehouseMetadata = stockZone.metadata as { warehouseId: number, isSaleArea: boolean };
      if (warehouseMetadata.warehouseId !== warehouseId) throw new BaseException(Errors.WAREHOUSE.STOCK_ZONE_NOT_FOUND);
      dataToUpdate.stockZoneId = stockZoneId;
    }

    if (note) { dataToUpdate.note = note; }

    const { validatedTransactionItems, totalQuantityByBarcode, totalQuantityByRequestItem } =
      await this.processTransactionItems(transactionItems, requestItems, platformId, warehouseId, stockZoneId);

    this.validateExportQuantities(totalQuantityByBarcode, totalQuantityByRequestItem);
    const { itemsToCreate, itemsToUpdate, itemsToDelete } = this.processUpsertTransactionItems(foundTransactionItems, validatedTransactionItems);

    return this.txHost.withTransaction({
      maxWait: 5000,
      timeout: 10000,
    }, async () => {
      const exportTransactionItems = validatedTransactionItems.map(({ productId, ...item }) => ({ ...item, platformId }));
      const exTran = await this.exportTransactionsRepository.updateExportTransaction(platformId, id, dataToUpdate);

      if (itemsToCreate.length) {
        await this.exportTransactionItemRepository.createMany(itemsToCreate.map((item) => ({ ...item, platformId, transactionId: id })));
      }
      if (itemsToUpdate.length) {
        await this.exportTransactionItemRepository.updateMany(platformId, id, itemsToUpdate);
      }
      if (itemsToDelete.length) {
        await this.exportTransactionItemRepository.deleteMany(platformId, id, itemsToDelete);
      }

      const exportedQuantityValues = this.getExportedQuantityValues(platformId, existedExportRequest.id, totalQuantityByRequestItem);
      await this.exportRequestItemRepository.updateExportedQuantities(exportedQuantityValues, 'increment');

      const { uniqueBarcodeQuantityValues, productIdGroups } = this.getStockUpdateValues(validatedTransactionItems);
      await this.barcodeStockService.upsertMany({
        platformId,
        stockZoneId,
        warehouseId: existedExportRequest.warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'decrement');
      await this.productStockService.updatePhysicalQuantities({
        platformId,
        warehouseId: existedExportRequest.warehouseId,
        items: uniqueBarcodeQuantityValues,
      }, 'decrement');

      await this.productStockService.updateAvailableQuantityByProductIds(existedExportRequest.warehouseId, platformId, productIdGroups);

      const interTransfer = existedExportRequest.type.name === ExportTypeNames.WAREHOUSE_TRANSFER
        ? {
          requestType: ExportTypeNames.WAREHOUSE_TRANSFER,
          items: requestItems
            .filter((item) => !!totalQuantityByRequestItem.get(`${item.productId}_${item.lineItemId}`))
            .map((item) => ({
              productId: item.productId,
              productName: item.productName,
              sku: item.sku,
              uomId: item.uomId,
              uomName: item.uomName,
              lineItemId: item.lineItemId,
              requestedQuantity: totalQuantityByRequestItem.get(`${item.productId}_${item.lineItemId}`)?.totalQuantity,
            })),
        }
        : { requestType: existedExportRequest.type.name };

      const status = await this.exportRequestsRepository.updateStatusByRequestId(platformId, {
        requestId,
        requestItemCount: requestItems.length,
      }, interTransfer, exportTransactionItems);

      if (status === ExportRequestStatus.PARTIAL_OPEN) {
        const { EXPORT_TRANSACTION_CODE_PREFIX } = COMMON_CONSTANT;
        const code = generateCode(EXPORT_TRANSACTION_CODE_PREFIX);

        await this.exportTransactionsRepository.createExportTransaction({
          platformId,
          code,
          requestId: exportTransaction.requestId,
          stockZoneId: exportTransaction.stockZoneId,
          creatorId,
          creatorName,
          status: ExportTransactionStatus.DRAFT,
          note: exportTransaction.note,
        }, []);
      }

      // Create Order Barcode
      if (
        existedExportRequest.referenceCode &&
        existedExportRequest.referenceCode.startsWith(OrderType.SO) &&
        existedExportRequest.type.name === ExportTypeNames.SALES_ORDER
      ) {
        const createOrderBarcodesBody = new CreateOrderBarcodesRequest({
          platformId,
          orderCode: existedExportRequest.referenceCode,
          barcodes: exportTransactionItems.map((item) => ({
            itemLineId: item.itemLineId,
            barcodeId: item.barcodeId,
            quantity: item.quantity,
          })),
        });

        const createOrderBarcodes = this.orderGrpcClient.createOrderBarcodes(createOrderBarcodesBody);

        try {
          await firstValueFrom(createOrderBarcodes);
        } catch (error) {
          throw new BaseException(Errors.WAREHOUSE.CREATE_ORDER_BARCODE_FAILED);
        }

        const order = new GetOrderByCodeResponse(await firstValueFrom(this.orderGrpcClient.getOrderByCode(new GetOrderByCodeRequest({
          platformId,
          code: existedExportRequest.referenceCode,
        }))));

        if (!order) throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);

        // Ensure the order is enqueued for electronic invoice preparation after export completion
        const delayInMinutes = Number.isFinite(this.orderToInvoiceDelay) ? this.orderToInvoiceDelay : DEFAULT_E_INVOICE_DELAY;
        const runAtTimestamp = Date.now() + delayInMinutes * 60 * 1000;
        if (!Number.isFinite(runAtTimestamp)) throw new BaseException(Errors.DEFAULT);

        await firstValueFrom(this.orderGrpcClient.addToOrderQueue(new AddToOrderQueueRequest({
          platformId,
          orderId: order.id,
          type: 'prepareElectronicInvoice',
          runAt: new Date(runAtTimestamp).toISOString(),
        })));
      }

      return exTran || exportTransaction;
    });
  }

  async updateDraftExportTransaction(platformId: number, id: number, data: UpdateExportTransactionParams) {
    const dataToUpdate: Prisma.WarehouseServiceExportTransactionUncheckedUpdateInput = {};
    const exportTransaction = await this.exportTransactionsRepository.findExportTransactionById(platformId, id, {
      warehouseServiceExportTransactionItems: true,
      request: {
        include: { warehouseExportRequestItems: true, type: true },
      },
    });

    if (!exportTransaction) throw new BaseException(Errors.WAREHOUSE.EXPORT_TRANSACTION_NOT_FOUND);
    if (exportTransaction.status !== ExportTransactionStatus.DRAFT) throw new BaseException(Errors.DEFAULT);

    const { warehouseServiceExportTransactionItems: foundTransactionItems } = exportTransaction;
    const existedExportRequest = exportTransaction.request as ExportRequest;
    const { stockZoneId, transactionItems, note } = data;
    const { warehouseId } = existedExportRequest as ExportRequest;

    if (stockZoneId !== exportTransaction.stockZoneId) {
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
      let exTran;
      if (dataToUpdate.stockZoneId || dataToUpdate.note) {
        exTran = await this.exportTransactionsRepository.updateExportTransaction(platformId, id, dataToUpdate);
      }
      if (itemsToCreate.length) {
        await this.exportTransactionItemRepository.createMany(itemsToCreate.map((item) => ({ ...item, platformId, transactionId: id })));
      }
      if (itemsToUpdate.length) {
        await this.exportTransactionItemRepository.updateMany(platformId, id, itemsToUpdate);
      }
      if (itemsToDelete.length) {
        await this.exportTransactionItemRepository.deleteMany(platformId, id, itemsToDelete);
      }
      return exTran || exportTransaction;
    });
  }

  async getAmountOfProductExportedSkinCare(platformId: number, from: string, to: string) {
    const result = await this.exportTransactionsRepository.getAmountOfProductExportedSkinCare(platformId, from, to);
    return result.map((item) => ({
      ...item,
      exportedSkinCareQuantity: Number(item.exportedSkinCareQuantity),
    }));
  }

  // async rollbackExportTransaction(platformId: number, exportRequestId: number) {
  //   const exportRequest = await this.exportRequestsRepository.findExportRequestById(platformId, exportRequestId, {
  //     warehouseExportTransactions: {
  //       include: {
  //         warehouseServiceExportTransactionItems: true,
  //       }
  //     },
  //     warehouseExportRequestItems: true,
  //   });
  //   if (!exportRequest) throw new BaseException(Errors.WAREHOUSE.EXPORT_REQUEST_NOT_FOUND);

  //   const { warehouseExportTransactions, warehouseExportRequestItems, warehouseId } = exportRequest;

  //   if (!warehouseExportTransactions || warehouseExportTransactions.length === 0) {
  //     return;
  //   }

  //   // Collect all product IDs for updating available quantity at the end
  //   const allProductIds = new Set<number>();

  //   // Process each transaction
  //   for (const transaction of warehouseExportTransactions) {
  //     const transactionWithItems = transaction as typeof transaction & { warehouseServiceExportTransactionItems: WarehouseServiceExportTransactionItem[] };
  //     const { stockZoneId, warehouseServiceExportTransactionItems: transactionItems } = transactionWithItems;

  //     if (!transactionItems || transactionItems.length === 0) {
  //       continue;
  //     }

  //     const { validatedTransactionItems } =
  //       await this.processTransactionItems(transactionItems, warehouseExportRequestItems, platformId, warehouseId, stockZoneId);

  //     const { uniqueBarcodeQuantityValues, productIdGroups, barcodeIdGroups } = this.getStockUpdateValues(validatedTransactionItems);

  //     // Add product IDs to the set
  //     productIdGroups.forEach(productId => allProductIds.add(productId));

  //     // Rollback barcode stock
  //     await this.barcodeStockService.upsertMany({
  //       platformId,
  //       stockZoneId,
  //       warehouseId,
  //       items: uniqueBarcodeQuantityValues,
  //     }, 'increment');

  //     // Rollback product stock
  //     await this.productStockService.upsertMany(
  //       platformId,
  //       warehouseId,
  //       Array.from(barcodeIdGroups.keys()),
  //     );

  //     // Rollback physical quantities
  //     await this.productStockService.updatePhysicalQuantities({
  //       platformId,
  //       warehouseId,
  //       items: uniqueBarcodeQuantityValues,
  //     }, 'increment');
  //   }

  //   // Update available quantity for all products
  //   if (allProductIds.size > 0) {
  //     await this.productStockService.updateAvailableQuantityByProductIds(
  //       warehouseId,
  //       platformId,
  //       Array.from(allProductIds),
  //     );
  //   }
  // }
}
