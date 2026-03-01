import { CACHE_CONSTANT, COMMON_CONSTANT, SortOrder } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { GetAmountOfProductSoldRequest, GetAmountOfProductSoldResponse } from '@n-protos/gen/src/protos/order-services_pb';
import { GetListActiveProductIdRequest, GetListActiveProductIdResponse } from '@n-protos/gen/src/protos/product-services_pb';
import {
  GetAmountToBeExportedRequest,
  GetAmountToBeExportedResponse,
  GetAmountToBeImportedRequest,
  GetAmountToBeImportedResponse,
  GetStocksRequest,
  GetStocksResponse,
  GetAmountOfProductExportedSkinCareRequest,
  GetAmountOfProductExportedSkinCareResponse,
} from '@n-protos/gen/src/protos/warehouse-services_pb';
import { makePaginationResponse } from '@n-utils';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import {
  CategoryType, PurchasingConfigurationType,
} from '@prisma/client';
import { Cache } from 'cache-manager';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { CategoryRepository } from '../categories/categories.repository';
import { ConfigurationRepository } from '../configurations/configuration.repository';
import { FilterStockLimitParams, StockLimitSortBy } from './dtos/filter-stock-limit.dto';
import { StockLimitRepository } from './stock-limit.repository';

interface StockLimit {
  platformId: number;
  productId: number;
  productName: string;
  uomId: number;
  uomName: string;
  sku: string;
  warehouseId: number;
  warehouseName: string;
  soldQuantity: number;
  physicalQuantity: number;
  quantityToExport: number;
  quantityToImport: number;
  sellableDays: number;
}
@Injectable()
export class StockLimitService {
  private warehouseGrpcClient;

  private orderGrpcClient;

  private productGrpcClient;

  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly stockLimitRepository: StockLimitRepository,
    private readonly configurationRepository: ConfigurationRepository,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @Inject('WAREHOUSE_GRPC_SERVICE') private readonly warehouseServiceGrpc: ClientGrpc,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderServiceGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productServiceGrpc: ClientGrpc,
  ) {
    this.warehouseGrpcClient = this.warehouseServiceGrpc.getService('WarehouseServices');
    this.orderGrpcClient = this.orderServiceGrpc.getService('OrderServices');
    this.productGrpcClient = this.productServiceGrpc.getService('ProductServices');
  }

  async getData(platformId: number, filter: FilterStockLimitParams) {
    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE } = filter;
    const data = await this.stockLimitRepository.getData(platformId, filter, page, pageSize);

    const count = await this.stockLimitRepository.countAll(
      platformId,
      filter,
    );

    const paginationResponse = makePaginationResponse(data, page, pageSize, Number(count));

    return paginationResponse;
  }

  async filterData(platformId: number, filter: FilterStockLimitParams, data: {
    data: StockLimit[];
    createdAt: Date;
  }) {
    const { page = COMMON_CONSTANT.DEFAULT_PAGE, pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE } = filter;

    let filteredData = data.data;

    filteredData = filteredData.filter((one) => one.platformId === platformId);

    const {
      search,
      warehouseIds,
      date,
      status,
      sortBy = StockLimitSortBy.SELLABLE_DAYS,
      sortDirection = SortOrder.DESC,
    } = filter;

    const daysToCalculateSalesSpeed = (await this.configurationRepository.findLatestByNameAndDate(platformId, PurchasingConfigurationType.NUMBER_OF_DAYS_TO_CALCULATE_SALES_SPEED, date)).value;

    const minimumProjectedNumberOfDaysToPurchase =
      (await this.configurationRepository.findLatestByNameAndDate(platformId, PurchasingConfigurationType.MINIMUM_PROJECTED_NUMBER_OF_DAYS_TO_PURCHASE, date)).value;

    const maximumProjectedNumberOfDaysToPurchase =
      (await this.configurationRepository.findLatestByNameAndDate(platformId, PurchasingConfigurationType.MAXIMUM_PROJECTED_NUMBER_OF_DAYS_TO_PURCHASE, date)).value;

    filteredData = filteredData.map((one) => ({
      ...one,
      maxQuantity: Math.round(
        (one.soldQuantity / daysToCalculateSalesSpeed) * maximumProjectedNumberOfDaysToPurchase -
        (one.physicalQuantity - one.quantityToExport + one.quantityToImport),
      ),
      minQuantity: Math.round(
        (one.soldQuantity / daysToCalculateSalesSpeed) * minimumProjectedNumberOfDaysToPurchase -
        (one.physicalQuantity - one.quantityToExport + one.quantityToImport),
      ),
    }));

    if (search) {
      filteredData = filteredData.filter((one) => one.productName.toLowerCase().includes(search.toString().toLowerCase())
        || one.sku.toLowerCase().includes(search.toString().toLowerCase()));
    }

    if (warehouseIds?.length) {
      filteredData = filteredData.filter((one) => warehouseIds.includes(one.warehouseId));
    }

    if (status === 'INSTOCK') {
      filteredData = filteredData.filter((one) => one.sellableDays === null || one.sellableDays >= minimumProjectedNumberOfDaysToPurchase);
    }

    if (status === 'OUTSTOCK') {
      filteredData = filteredData.filter((one) => one.sellableDays !== null && one.sellableDays < minimumProjectedNumberOfDaysToPurchase);
    }

    if (sortBy) {
      filteredData.sort((a, b) => {
        const aValue = a[sortBy];
        const bValue = b[sortBy];

        const isANullOrZero = aValue === null || aValue === 0;
        const isBNullOrZero = bValue === null || bValue === 0;

        if (isANullOrZero && isBNullOrZero) return 0;
        if (isANullOrZero) return 1;
        if (isBNullOrZero) return -1;

        if (sortDirection === SortOrder.ASC) {
          return aValue > bValue ? 1 : -1;
        }
        return aValue < bValue ? 1 : -1;
      });
    }

    const paginatedData = filteredData.slice((page - 1) * pageSize, page * pageSize);

    const paginationResponse = makePaginationResponse(paginatedData, page, pageSize, Number(filteredData.length));

    return {
      ...paginationResponse,
      lastUpdated: data.createdAt,
    };
  }

  async generateAndCacheData(platformId: number) {
    const data = await this.generateData(platformId);

    await this.cacheManager.set(CACHE_CONSTANT.STOCK_LIMIT, JSON.stringify({
      data,
      createdAt: new Date(),
    }), { ttl: 60 * 10 });

    return data;
  }

  async generateData(platformId: number, dateToCalculate?: Date) {
    const date = dateToCalculate ? moment(dateToCalculate).tz(TIMEZONE_VN) : moment().tz(TIMEZONE_VN);

    const warehouses = await this.categoryRepository.getCategories(platformId, CategoryType.warehouse);

    const configuration = await this.configurationRepository.findLatestByNameAndDate(platformId, PurchasingConfigurationType.NUMBER_OF_DAYS_TO_CALCULATE_SALES_SPEED, date.toDate());

    const numberOfDaysToCalculateSalesSpeed = configuration?.value ?? 30;

    const getStocksRequest = new GetStocksRequest({
      platformId,
    });

    const getStocks = this.warehouseGrpcClient.getStocks(getStocksRequest);

    const { stocks } = new GetStocksResponse(await firstValueFrom(getStocks));

    const getAmountToBeExportedRequest = new GetAmountToBeExportedRequest({
      platformId,
    });

    const getAmountToBeExported = this.warehouseGrpcClient.getAmountToBeExported(getAmountToBeExportedRequest);

    const { products: amountsToBeExported } = new GetAmountToBeExportedResponse(await firstValueFrom(getAmountToBeExported));

    const getAmountToBeImportedRequest = new GetAmountToBeImportedRequest({
      platformId,
    });

    const getAmountToBeImported = this.warehouseGrpcClient.getAmountToBeImported(getAmountToBeImportedRequest);

    const { products: amountsToBeImported } = new GetAmountToBeImportedResponse(await firstValueFrom(getAmountToBeImported));

    const from = date.clone().subtract(numberOfDaysToCalculateSalesSpeed, 'days').startOf('day').toISOString();
    const to = date.clone().endOf('day').toISOString();

    const getAmountOfProductSoldRequest = new GetAmountOfProductSoldRequest({
      platformId,
      from,
      to,
    });

    const getAmountOfProductSold = this.orderGrpcClient.getAmountOfProductSold(getAmountOfProductSoldRequest);

    const { productAmounts: amountOfProductsSold } = new GetAmountOfProductSoldResponse(await firstValueFrom(getAmountOfProductSold));

    const getAmountOfProductExportedSkinCareRequest = new GetAmountOfProductExportedSkinCareRequest({
      platformId,
      from,
      to,
    });

    const getAmountOfProductExportedSkinCare = this.warehouseGrpcClient.getAmountOfProductExportedSkinCare(getAmountOfProductExportedSkinCareRequest);

    const { exportedSkinCares: amountOfProductExportedSkinCare } = new GetAmountOfProductExportedSkinCareResponse(await firstValueFrom(getAmountOfProductExportedSkinCare));

    // Get list inactive product id
    const getListActiveProductIdRequest = new GetListActiveProductIdRequest({
      platformId,
    });

    const getListActiveProductId = this.productGrpcClient.getListActiveProductId(getListActiveProductIdRequest);

    const { productIds: activeProductIds } = new GetListActiveProductIdResponse(await firstValueFrom(getListActiveProductId));

    const data = stocks
      .filter(({ productId }) => activeProductIds.includes(productId))
      .map(({ productId, warehouseId }) => {
        const stock = stocks.find((one) => one.productId === productId && one.warehouseId === warehouseId);

        const amountToBeExported = amountsToBeExported.find((product) => product.productId === productId && product.warehouseId === warehouseId);

        const amountToBeImported = amountsToBeImported.find((product) => product.productId === productId && product.warehouseId === warehouseId);

        const soldQuantity = amountOfProductsSold.filter((product) => product.productId === productId && product.warehouseId === warehouseId).reduce((acc, product) => acc + product.soldQuantity, 0);

        const exportedSkinCareQuantity = amountOfProductExportedSkinCare.find((product) => product.productId === productId && product.warehouseId === warehouseId)?.exportedSkinCareQuantity ?? 0;

        return {
          platformId,
          productId,
          productName: stock?.productName ?? amountToBeExported?.productName ?? amountToBeImported?.productName ?? '',
          sku: stock?.sku ?? amountToBeExported?.sku ?? amountToBeImported?.sku ?? '',
          uomId: stock?.uomId ?? amountToBeExported?.uomId ?? amountToBeImported?.uomId ?? 0,
          uomName: stock?.uomName ?? amountToBeExported?.uomName ?? amountToBeImported?.uomName ?? '',
          warehouseId,
          warehouseName: warehouses.find((one) => one.id === warehouseId)?.name ?? '',
          warehouseColor: warehouses.find((one) => one.id === warehouseId)?.color ?? '',
          soldQuantity,
          physicalQuantity: stock?.physicalQuantity ?? 0,
          quantityToExport: amountToBeExported?.quantityToExport ?? 0,
          quantityToImport: amountToBeImported?.quantityToImport ?? 0,
          exportedSkinCareQuantity,
          sellableDays: soldQuantity / numberOfDaysToCalculateSalesSpeed > 0 ? Math.floor((stock?.physicalQuantity ?? 0) / (soldQuantity / numberOfDaysToCalculateSalesSpeed)) : null,
        };
      });

    const dataWithNullSellableDays = data.filter((one) => one.sellableDays === null);

    const dataWithSellableDays = data.filter((one) => one.sellableDays !== null);

    const sortedData = dataWithSellableDays.sort((a, b) => a.sellableDays - b.sellableDays);

    sortedData.push(...dataWithNullSellableDays);

    return sortedData;
  }

  async getDataToday(platformId: number) {
    const cachedData = await this.cacheManager.get(CACHE_CONSTANT.STOCK_LIMIT);

    if (cachedData) {
      return JSON.parse(cachedData as string)?.data;
    }

    const data = await this.generateData(platformId);

    await this.cacheManager.set(CACHE_CONSTANT.STOCK_LIMIT, JSON.stringify({
      data,
      createdAt: new Date(),
    }), { ttl: 60 * 5 });

    return data;
  }
}
