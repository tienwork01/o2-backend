import { makePaginationResponse } from '@n-utils';
import { Inject, Injectable } from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { ClientGrpc } from '@nestjs/microservices';
import {
  FindHighestPricesByProductIdsResponse,
  FindHighestPricesByProductIdsRequest,
  GetTotalConsumptionUnitsByProductIdsRequest,
  GetTotalConsumptionUnitsByProductIdsResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import { firstValueFrom } from 'rxjs';
import { BarcodesRepository } from '../barcodes/barcodes.repository';
import { FilterProductStockParams } from './dto/filter-product-stock.dto';
import { ProductStockRepository } from './product-stocks.repository';
import { FilterProductStockOptionParams } from './dto/filter-product-stock-option.dto';
import { GetProductInfoParams } from './dto/get-product-info.dto';
import { CategoriesRepository } from '../categories/categories.repository';
import { FilterProductStockSummaryParams } from './dto/filter-product-stock-summary.dto';

type ProductStockParams = {
  productId: number;
  requestedQuantity: number;
};

type StockUpsertManyParams = {
  platformId: number;
  warehouseId: number;
  items: {
    barcodeId: number;
    quantity: number;
  }[];
};

type StockUpdateManyParams = {
  platformId: number;
  warehouseId: number;
  items: Map<number, number>;
};

type UpdateQuantityValues =
  [platform_id: number, warehouse_id: number, product_id: number, quantity: number];

@Injectable()
export class ProductStockService {
  private productGrpcClient;

  constructor(
    private readonly productStockRepository: ProductStockRepository,
    private readonly categoriesRepository: CategoriesRepository,
    private readonly barcodeRepository: BarcodesRepository,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
  }

  async findAll(platformId: number, filter: FilterProductStockParams) {
    const data = await this.productStockRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.productStockRepository.count(
      platformId,
      filter,
    );

    const productIds = data.map((item) => item.productId);

    // Fetch prices via gRPC
    const findHighestPricesByProductIdsRequest = new FindHighestPricesByProductIdsRequest({
      platformId,
      productIds,
    });
    const findHighestPricesByProductIds = this.productGrpcClient.findHighestPricesByProductIds(findHighestPricesByProductIdsRequest);
    const { prices } = new FindHighestPricesByProductIdsResponse(await firstValueFrom(findHighestPricesByProductIds));

    // Fetch totalConsumptionUnit via gRPC
    const getTotalConsumptionUnitsRequest = new GetTotalConsumptionUnitsByProductIdsRequest({
      platformId,
      productIds,
    });
    const getTotalConsumptionUnits = this.productGrpcClient.getTotalConsumptionUnitsByProductIds(getTotalConsumptionUnitsRequest);
    const { productConsumptions } = new GetTotalConsumptionUnitsByProductIdsResponse(await firstValueFrom(getTotalConsumptionUnits));

    const enrichedData = data.map((item) => {
      const price = prices.find((productPrice) => productPrice.productId === item.productId)?.sellingPrice;
      const consumption = productConsumptions.find((pc) => pc.productId === item.productId)?.totalConsumptionUnit;
      return {
        ...item,
        sellingPrice: price !== undefined ? price : null,
        totalConsumptionUnit: consumption !== undefined ? consumption : null,
      };
    });

    return makePaginationResponse(enrichedData, filter.page, filter.pageSize, Number(count));
  }

  async findSummary(platformId: number, filter: FilterProductStockSummaryParams) {
    let warehouses = await this.categoriesRepository.getCategories(platformId, CategoryType.warehouse);

    if (filter.warehouseIds && filter.warehouseIds.length > 0) {
      warehouses = warehouses.filter((warehouse) => filter.warehouseIds.includes(warehouse.id));
    }

    if (filter.sortBy && filter.sortBy !== 'product') {
      if (!warehouses.map((warehouse) => warehouse.id?.toString()).includes(filter.sortBy)) {
        throw new BaseException(Errors.WAREHOUSE.INVALID_SORT_BY);
      }
    }
    const data = await this.productStockRepository.findSummary(
      platformId,
      filter,
      warehouses,
    );

    const productIds = data.map((item) => item.productId);
    const findHighestPricesByProductIdsRequest = new FindHighestPricesByProductIdsRequest({
      platformId,
      productIds,
    });
    const findHighestPricesByProductIds = this.productGrpcClient.findHighestPricesByProductIds(findHighestPricesByProductIdsRequest);
    const { prices } = new FindHighestPricesByProductIdsResponse(await firstValueFrom(findHighestPricesByProductIds));

    const formattedData = data.map((item) => {
      const price = prices.find((productPrice) => productPrice.productId === item.productId)?.sellingPrice;

      return {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        uomId: item.uomId,
        uomName: item.uomName,
        sellingPrice: price !== undefined ? price : null,
        stocks: warehouses.map((warehouse) => ({
          warehouseId: warehouse.id,
          warehouseName: warehouse.name,
          warehouseColor: warehouse.color,
          availableQuantity: item[`${warehouse.id}-availableQuantity`],
          physicalQuantity: item[`${warehouse.id}-physicalQuantity`],
        })),
      };
    });

    const { count } = await this.productStockRepository.countSummary(
      platformId,
      filter,
    );

    return makePaginationResponse(formattedData, filter.page, filter.pageSize, Number(count));
  }

  async export(platformId: number, filter: FilterProductStockParams) {
    const data = await this.productStockRepository.export(
      platformId,
      filter,
    );

    const productIds = data.map((item) => item.productId);

    // Fetch totalConsumptionUnit via gRPC
    const getTotalConsumptionUnitsRequest = new GetTotalConsumptionUnitsByProductIdsRequest({
      platformId,
      productIds,
    });
    const getTotalConsumptionUnits = this.productGrpcClient.getTotalConsumptionUnitsByProductIds(getTotalConsumptionUnitsRequest);
    const { productConsumptions } = new GetTotalConsumptionUnitsByProductIdsResponse(await firstValueFrom(getTotalConsumptionUnits));

    const enrichedData = data.map((item) => {
      const consumption = productConsumptions.find((pc) => pc.productId === item.productId)?.totalConsumptionUnit;
      return {
        ...item,
        totalConsumptionUnit: consumption !== undefined ? consumption : null,
      };
    });

    return enrichedData;
  }


  async findOption(platformId: number, filter: FilterProductStockOptionParams) {
    const data = await this.productStockRepository.findOption(
      platformId,
      filter,
    );

    const { count } = await this.productStockRepository.countOption(
      platformId,
      filter,
    );

    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async upsertMany(platformId: number, warehouseId: number, barcodeIds: number[]) {
    const barcodes = await this.barcodeRepository.getBarcodesByIds(platformId, barcodeIds);

    const productMap = new Map<number, any>();
    barcodes.forEach((barcode) => productMap.set(barcode.productId, {
      productId: barcode.productId,
      sku: barcode.sku,
      productName: barcode.productName,
      uomId: barcode.uomId,
      uomName: barcode.uomName,
    }));

    const productIds = Array.from(productMap.keys());
    const products = await this.productStockRepository.findByProductIds(platformId, productIds, warehouseId);

    const productStockCreateValues = [];
    productMap.forEach((product, productId) => {
      if (!products.some((p) => p.productId === productId)) {
        productStockCreateValues.push({
          platformId,
          ...product,
          warehouseId,
          availableQuantity: 0,
          physicalQuantity: 0,
        });
      }
    });

    if (productStockCreateValues.length) {
      await this.productStockRepository.createMany({
        data: productStockCreateValues,
      });
    }
  }

  async checkAvailableQuantity(platformId: number, warehouseId: number, items: ProductStockParams[]) {
    // Calculate the total requestedQuantity by productId
    const totalRequested = items.reduce((acc, item) => {
      acc[item.productId] = (acc[item.productId] || 0) + item.requestedQuantity;
      return acc;
    }, {});

    // Get the productIds to query the database
    const productIds = Object.keys(totalRequested).map(Number);

    // Query the availableQuantity from the warehouseServiceProductStocks table
    const stocks = await this.productStockRepository.findByProductIds(platformId, productIds, warehouseId);

    if (stocks.length === 0) return false;

    // Check the available quantity for each productId
    const insufficientStocks = stocks.filter((stock) =>
      stock.availableQuantity < totalRequested[stock.productId]);

    if (insufficientStocks.length > 0) return false;

    return true; // All products have sufficient quantities
  }

  async updatePhysicalQuantities(data: StockUpsertManyParams, operation: 'increment' | 'decrement'): Promise<void> {
    const { platformId, warehouseId, items } = data;
    const barcodeIds = items.map(({ barcodeId }) => barcodeId);

    // Fetch barcodes for the given barcodeIds
    const barcodes = await this.barcodeRepository.getBarcodesByIds(platformId, barcodeIds);

    // Create a map of product quantities with barcode and productId
    const productMap = new Map<number, number>();

    barcodes.forEach(({ id: barcodeId, productId }) => {
      const itemQuantity = items.find(({ barcodeId: id }) => id === barcodeId)?.quantity || 0;
      const productQuantity = productMap.get(productId) || 0;
      productMap.set(productId, productQuantity + itemQuantity);
    });

    // Prepare update operations
    const productStockUpdateValues: UpdateQuantityValues[] = [];
    productMap.forEach((quantity, productId) => {
      // If the product exists, update the quantity
      productStockUpdateValues.push([platformId, warehouseId, productId, quantity]);
    });

    await this.productStockRepository.updatePhysicalQuantities(productStockUpdateValues, operation);
  }

  async updateAvailableQuantities(data: StockUpdateManyParams, operation: 'decrement' | 'increment') {
    const { platformId, warehouseId, items } = data;

    const productStockUpdateValues = [];
    items.forEach((quantity, productId) => {
      // If the product exists, update the quantity
      productStockUpdateValues.push([platformId, warehouseId, productId, quantity] as UpdateQuantityValues);
    });

    // Perform update and create operations
    await this.productStockRepository.updateAvailableQuantities(
      productStockUpdateValues,
      operation,
    );
  }

  async updateAvailableQuantityByProductIds(warehouseId: number, platformId: number, productIds: number[]) {
    return this.productStockRepository.updateAvailableQuantityByProductIds(warehouseId, platformId, productIds);
  }

  async getProductsBySku(platformId: number, body: GetProductInfoParams) {
    const { warehouseId, data } = body;
    const listProducts = await this.productStockRepository.inventory(platformId, {
      warehouseId,
      skus: data.map((product) => product.sku),
    });

    const productsMap = new Map<string, number>();
    data.forEach((product) => {
      productsMap.set(product.sku, product.quantity);
    });

    return listProducts.map((product) => ({
      ...product,
      quantity: productsMap.get(product.sku),
    }));
  }

  async getStocks(platformId: number) {
    return this.productStockRepository.getStocks(platformId);
  }

  async findByProductIds(platformId: number, productIds: number[], warehouseId?: number) {
    return this.productStockRepository.findByProductIds(platformId, productIds, warehouseId);
  }
}
