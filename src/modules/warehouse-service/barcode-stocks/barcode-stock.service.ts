import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { CategoryType, Prisma } from '@prisma/client';
import { BarcodeStockRepository } from './barcode-stock.repository';
import { FilterBarcodeStockParams } from './dto/filter-barcode-stock.dto';
import { CategoriesRepository } from '../categories/categories.repository';

type StockUpsertManyParams = {
  platformId: number;
  warehouseId: number;
  stockZoneId: number;
  items: {
    barcodeId: number;
    quantity: number;
  }[];
};

type UpdateQuantityValues =
  [platform_id: number, warehouse_id: number, stock_zone_id: number, barcode_id: number, quantity: number];

@Injectable()
export class BarcodeStockService {
  constructor(
    private readonly categoriesRepository: CategoriesRepository,
    private readonly barcodeStockRepository: BarcodeStockRepository,
  ) { }

  async findAll(platformId: number, filter: FilterBarcodeStockParams) {
    const data = await this.barcodeStockRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.barcodeStockRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async findSummary(platformId: number, filter: FilterBarcodeStockParams) {
    let warehouses = await this.categoriesRepository.getCategories(platformId, CategoryType.warehouse);

    if (filter.warehouseIds && filter.warehouseIds.length > 0) {
      warehouses = warehouses.filter((warehouse) => filter.warehouseIds.includes(warehouse.id));
    }

    const data = await this.barcodeStockRepository.findSummary(
      platformId,
      filter,
      warehouses,
    );

    const formattedData = data.map((item) => ({
      productId: item.productId,
      expDate: item.expDate,
      lotNumber: item.lotNumber,
      barcode: item.barcode,
      stocks: warehouses.map((warehouse) => ({
        warehouseId: warehouse.id,
        warehouseName: warehouse.name,
        warehouseColor: warehouse.color,
        quantity: item[`${warehouse.id}-quantity`],
      })),
    }));

    const { count } = await this.barcodeStockRepository.countSummary(
      platformId,
      filter,
    );

    return makePaginationResponse(formattedData, filter.page, filter.pageSize, Number(count));
  }

  async upsertMany(data: StockUpsertManyParams, operation: 'increment' | 'decrement') {
    const {
      platformId, warehouseId, stockZoneId, items,
    } = data;
    const barcodeIds = items.map(({ barcodeId }) => barcodeId);

    const barcodeStocks = await this.barcodeStockRepository.getByWarehouseIdAndStockZoneIdAndBarcodeIds(
      platformId,
      warehouseId,
      stockZoneId,
      barcodeIds,
    );

    const barcodeStockMap = new Map(barcodeStocks.map(({ barcodeId, quantity }) => [barcodeId, quantity]));

    const barcodeStockUpdateValues: UpdateQuantityValues[] = [];
    const barcodeStockCreateValues: Prisma.WarehouseServiceBarcodeStockCreateManyInput[] = [];

    items.forEach(({ barcodeId, quantity }) => {
      const barcodeStockQuantity = barcodeStockMap.get(barcodeId);
      const newQuantity = (barcodeStockQuantity || 0) + (operation === 'increment' ? quantity : -quantity);

      if (newQuantity >= 0 && barcodeStockQuantity >= 0) {
        barcodeStockUpdateValues.push([platformId, warehouseId, stockZoneId, barcodeId, quantity]);
      } else if (newQuantity < 0) {
        throw new BaseException(Errors.WAREHOUSE.STOCK_SHORTAGE);
      } else {
        barcodeStockCreateValues.push({
          platformId, barcodeId, warehouseId, stockZoneId, quantity,
        });
      }
    });

    if (barcodeStockUpdateValues.length) {
      await this.barcodeStockRepository.updateStockBarcodeQuantities(barcodeStockUpdateValues, operation);
    }

    if (barcodeStockCreateValues.length) {
      await this.barcodeStockRepository.createMany({ data: barcodeStockCreateValues });
    }
  }

  async validateBarcodeStocks(platformId: number, warehouseId: number, stockZoneId: number, barcodeIds: number[]) {
    const barcodeStocks = await this.barcodeStockRepository.getByWarehouseIdAndStockZoneIdAndBarcodeIds(
      platformId,
      warehouseId,
      stockZoneId,
      barcodeIds,
    );

    const barcodeStockMap = new Map<number, any>();
    barcodeStocks.forEach((barcode) => barcodeStockMap.set(barcode.barcodeId, barcode));

    barcodeIds.forEach((barcodeId) => {
      if (!barcodeStockMap.has(barcodeId)) {
        return false;
      }
      return null;
    });

    return true;
  }

  async validateBarcodeStocksWithQuantities(
    platformId: number,
    warehouseId: number,
    stockZoneId: number,
    items: {
      barcodeId: number,
      quantity: number,
    }[],
  ) {
    const barcodeStocks = await this.barcodeStockRepository.getByWarehouseIdAndStockZoneIdAndBarcodeIds(
      platformId,
      warehouseId,
      stockZoneId,
      items.map(({ barcodeId }) => barcodeId),
    );

    const barcodeStockMap = new Map<number, any>();
    barcodeStocks.forEach((barcode) => barcodeStockMap.set(barcode.barcodeId, barcode));

    items.forEach((item) => {
      const { barcodeId, quantity } = item;
      const barcodeStock = barcodeStockMap.get(barcodeId);
      if (!barcodeStock || barcodeStock.quantity < quantity) {
        return false;
      }
      return null;
    });

    return true;
  }

  async getBarcodeStocksWithProduct(platformId: number, warehouseId: number, stockZoneId?: number, productIds?: number[]) {
    const data = await this.barcodeStockRepository.getBarcodeStocksWithProduct(platformId, warehouseId, stockZoneId, productIds);

    return data.map((item) => ({
      productId: item.product_id,
      stockZoneId: item.stock_zone_id,
      warehouseId: item.warehouse_id,
      quantity: item.quantity,
    }));
  }
}
