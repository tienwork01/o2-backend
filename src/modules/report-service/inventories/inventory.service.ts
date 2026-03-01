import { EXPORT_INVENTORY_MAPPING } from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { GetListProductByGroupsRequest, GetListProductByGroupsResponse } from '@n-protos/gen/src/protos/product-services_pb';
import { makePaginationResponse } from '@n-utils';
import { mapKeys } from '@n-utils/map-key.util';
import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import moment from 'moment-timezone';
import { GetDetailInventoryParams } from './dtos/detail-inventory.dto';
import { FilterInventoryParams } from './dtos/filter-inventory.dto';
import { InventoryRepository } from './inventory.repository';

@Injectable()
export class InventoryService {
  private productGrpcClient;

  constructor(
    private readonly inventoryRepository: InventoryRepository,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
  }

  async findAll(platformId: number, filter: FilterInventoryParams) {
    let products = [];
    if (filter.groups) {
      const getListProductByGroupsBody = new GetListProductByGroupsRequest({
        platformId,
        groups: filter.groups,
      });

      const getListProductByGroups = this.productGrpcClient.getListProductByGroups(getListProductByGroupsBody);

      const getListProductByGroupsResponse = new GetListProductByGroupsResponse(await firstValueFrom(getListProductByGroups));

      products = getListProductByGroupsResponse?.products;
      if (products.length) {
        filter.productIds = products?.map((item) => item.id);
      }
    }

    const result = await this.inventoryRepository.findAll(filter);
    const { total } = await this.inventoryRepository.count(filter);

    return makePaginationResponse(result, filter.page, filter.pageSize, Number(total));
  }

  async preExport(platformId: number, filter: FilterInventoryParams) {
    let products = [];
    if (filter.groups) {
      const getListProductByGroupsBody = new GetListProductByGroupsRequest({
        platformId,
        groups: filter.groups,
      });

      const getListProductByGroups = this.productGrpcClient.getListProductByGroups(getListProductByGroupsBody);

      const getListProductByGroupsResponse = new GetListProductByGroupsResponse(await firstValueFrom(getListProductByGroups));

      products = getListProductByGroupsResponse?.products;
      if (products.length) {
        filter.productIds = products?.map((item) => item.id);
      }
    }

    return filter;
  }

  async export(filter: FilterInventoryParams, limit: number, offset: number) {
    const result = await this.inventoryRepository.export(filter, limit, offset);

    return result.map((data) => mapKeys(data, EXPORT_INVENTORY_MAPPING));
  }

  async getDetailInventory(platformId: number, filter: GetDetailInventoryParams) {
    const { column, warehouseId } = filter;
    if (column === 'totalExport' || column === 'totalImport') {
      const stockZones = await this.inventoryRepository.getStockZoneByWarehouseId(platformId, warehouseId);
      filter.stockZoneIds = stockZones.map((s) => s.id);
      if (column === 'totalExport') {
        return this.inventoryRepository.getDetailExport(filter);
      }
      return this.inventoryRepository.getDetailImport(filter);
    }

    // Check if barcode job is still running for beginningQuantity or endingQuantity
    // if (column === 'beginningQuantity' || column === 'endingQuantity') {
    //   const dateKey = moment.tz(filter.from || filter.to, TIMEZONE_VN).format('YYYY-MM-DD');
    //   const jobStatus = await this.checkBarcodeJobStatus(platformId, dateKey);

    //   if (jobStatus && jobStatus.status !== 'completed') {
    //     return {
    //       isSyncing: true,
    //       message: 'Dữ liệu barcode đang được đồng bộ, vui lòng thử lại sau',
    //       jobStatus: jobStatus.status,
    //       createdAt: jobStatus.createdAt,
    //     };
    //   }
    // }

    const data = await this.inventoryRepository.getDetailQuantity(filter, column);
    return data.map((item) => ({
      lotNumber: item.lotNumber,
      expDate: item.expDate,
      barcode: item.barcode,
      quantity: column === 'beginningQuantity' ? item.beginningQuantity : item.endingQuantity,
    })).filter((item) => item.quantity > 0);
  }

  async checkBarcodeJobStatus(platformId: number, dateKey: string) {
    const cacheKey = `barcodeJob_${platformId}_${dateKey}`;
    const status = await this.cacheManager.get<any>(cacheKey);

    // If no status in cache, it means:
    // 1. Job hasn't been triggered yet (no job running) -> consider as completed (no sync needed)
    // 2. Cache expired after 1 hour -> job was completed long ago -> consider as completed
    // 3. Job is running but cache was cleared -> very rare, but if job is running, cache should exist
    // So we treat "no status" as "completed" to allow data query
    if (!status) {
      return {
        status: 'completed',
        createdAt: null,
        completedAt: null,
      };
    }

    return {
      jobId: status.jobId,
      status: status.status || 'running',
      createdAt: status.createdAt,
      completedAt: status.completedAt,
    };
  }
}
