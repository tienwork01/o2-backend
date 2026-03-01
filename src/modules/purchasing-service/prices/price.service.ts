import moment from 'moment-timezone';
import { Inject, Injectable } from '@nestjs/common';
import { makePaginationResponse, parseToISODate } from '@n-utils';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { ClientGrpc } from '@nestjs/microservices';
import { BaseException } from '@n-exceptions';
import { firstValueFrom } from 'rxjs';
import {
  GetListProductByIdsRequest,
  GetListProductByIdsResponse,
  GetListVatByIdsRequest,
  GetListVatByIdsResponse,
  GetProductBySkuRequest,
  GetProductBySkuResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { CreatorInfo } from '@n-modules/customer-service/customers/dto/creator-info.dto';
import { mapKeys } from '@n-utils/map-key.util';
import { EXPORT_PURCHASING_PRICE_MAPPING } from '@n-constants/mapping.constant';
import { PriceRepository } from './price.repository';
import { FilterPriceDto } from './dtos/filter-price.dto';
import { CreatePriceDto, ImportPriceDto, ImportPriceResponse } from './dtos/create-price.dto';
import { SupplierRepository } from '../suppliers/supplier.repository';

@Injectable()
export class PriceService {
  private productGrpcClient;

  constructor(
    private readonly priceRepository: PriceRepository,
    private readonly supplierRepository: SupplierRepository,
    @Inject('PRODUCT_GRPC_SERVICE') private readonly productGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.productGrpcClient = this.productGrpc.getService('ProductServices');
  }

  async findAll(platformId: number, filter: FilterPriceDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.priceRepository.findAll(platformId, filter);
    const { count } = await this.priceRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async create(platformId: number, creatorInfo: CreatorInfo, data: CreatePriceDto) {
    const momentDateTime = moment.tz(TIMEZONE_VN).startOf('day');

    if (moment(data.start).isBefore(momentDateTime, 'day') ||
      (data.end && (
        moment(data.start).isAfter(data.end, 'day') ||
        momentDateTime.isAfter(data.end, 'day')
      ))
    ) {
      throw new BaseException(Errors.PURCHASING.PRICE.PRICE_TIME_INVALID);
    }

    if (!data.end && moment(data.start).isBefore(momentDateTime)) {
      throw new BaseException(Errors.PURCHASING.PRICE.PRICE_START_AFTER_TODAY);
    }

    const findProductsRequest = new GetListProductByIdsRequest({
      platformId,
      ids: [data.productId],
    });
    const findProducts = await this.productGrpcClient.getListProductByIds(findProductsRequest);
    const { products } = new GetListProductByIdsResponse(await firstValueFrom(findProducts));
    if (!products.length) {
      throw new BaseException(Errors.PURCHASING.PRICE.PRODUCT_NOT_FOUND);
    }

    const findVatsRequest = new GetListVatByIdsRequest({
      platformId,
      ids: [data.vatId],
    });
    const findVats = await this.productGrpcClient.getListVatByIds(findVatsRequest);
    const { vats } = new GetListVatByIdsResponse(await firstValueFrom(findVats));
    if (!vats.length) {
      throw new BaseException(Errors.PURCHASING.PRICE.VAT_NOT_FOUND);
    }

    const supplier = await this.supplierRepository.findById(platformId, data.supplierId);
    if (!supplier) {
      throw new BaseException(Errors.PURCHASING.SUPPLIER.SUPPLIER_NOT_FOUND);
    }

    const newPrice = {
      platformId,
      supplierId: data.supplierId,
      productId: products[0].id,
      productName: products[0].name,
      sku: products[0].sku,
      uomId: products[0].unitMeasurement.id,
      uomName: products[0].unitMeasurement.name,
      vatId: vats[0].id,
      vatName: vats[0].name,
      vatRate: Number(Number(vats[0].rate).toFixed(4)),
      price: data.price,
      start: data.start,
      end: data.end,
      creatorId: creatorInfo.creatorId,
      creatorName: creatorInfo.creatorName,
      isActive: data.isActive,
    };

    const overlappingPriceIds = (await this.priceRepository.overlappingPriceIds(
      platformId,
      data.supplierId,
      data.productId,
      data.start,
      data.end,
    )).map((item) => item.id);

    // Strict mode
    if (data.mode === 'strict') {
      if (!!overlappingPriceIds && overlappingPriceIds.length > 0) {
        throw new BaseException(Errors.PURCHASING.PRICE.PRICE_OVERLAPPING);
      }

      return this.priceRepository.createWithStrictMode(newPrice);
    }

    // Override mode
    return this.priceRepository.createWithOverrideMode(
      newPrice,
      overlappingPriceIds,
    );
  }

  async toggleActive(platformId: number, ids: number[], isActive: boolean, mode: 'override' | 'strict') {
    return this.priceRepository.toggleActive(platformId, ids, isActive, mode);
  }

  async createMany(platformId: number, creatorInfo: CreatorInfo, data: ImportPriceDto[]) {
    const successDataIds: number[] = [];
    const successData: ImportPriceResponse[] = [];
    const errorData: any[] = [];

    // eslint-disable-next-line no-restricted-syntax
    for await (const item of data) {
      try {
        const {
          productSku, supplierId, vatId, price, start,
        } = item;
        if (
          !productSku ||
          !supplierId ||
          !vatId ||
          !start ||
          price == null || price < 0
        ) {
          throw new BaseException(Errors.INVALID_INPUT);
        }

        const getProductBySkuRequest = new GetProductBySkuRequest({
          sku: item.productSku,
        });

        const getProductBySku = this.productGrpcClient.getProductBySku(getProductBySkuRequest);
        const getProductBySkuResponse = new GetProductBySkuResponse(await firstValueFrom(getProductBySku));

        if (!getProductBySkuResponse.product) {
          throw new BaseException(Errors.PRODUCT.SKU_INVALID);
        }

        const createdPrice = await this.create(platformId, creatorInfo, {
          productId: getProductBySkuResponse.product.id,
          supplierId: item.supplierId,
          vatId: item.vatId,
          price: item.price,
          start: item.start ? parseToISODate(item.start, 'from') : undefined,
          end: item.end ? parseToISODate(item.end, 'to') : undefined,
          isActive: item.isActive,
          mode: item.mode,
        });

        successDataIds.push(createdPrice.id);
      } catch (error) {
        errorData.push({
          ...item,
          start: item.start ? moment(item.start).tz(TIMEZONE_VN).format(COMMON_CONSTANT.DISPLAY_DATE_FORMAT) : undefined,
          end: item.end ? moment(item.end).tz(TIMEZONE_VN).format(COMMON_CONSTANT.DISPLAY_DATE_FORMAT) : undefined,
          errorMessage: error?.response?.message,
        });
      }
    }

    const successRecords = await this.priceRepository.findByIds(platformId, successDataIds, {
      supplier: true,
    });

    successData.push(...(successRecords ?? []).map((i) => ({
      ...i,
      productSku: i.sku,
      supplierName: i.supplier.name,
    })));

    return { successData, errorData };
  }

  async getForTemplate(platformId: number) {
    const prices = await this.priceRepository.getForTemplate(platformId);
    const suppliers = await this.supplierRepository.getForTemplate(platformId);

    const findVatsRequest = new GetListVatByIdsRequest({
      platformId,
      ids: [],
    });
    const findVats = await this.productGrpcClient.getListVatByIds(findVatsRequest);
    const { vats } = new GetListVatByIdsResponse(await firstValueFrom(findVats));

    return {
      prices,
      suppliers,
      vats,
    };
  }

  async export(platformId: number, filter: FilterPriceDto, limit: number, offset: number) {
    const reviews = await this.priceRepository.export(platformId, filter, limit, offset);
    const formatted = reviews.map((item) => mapKeys({
      sku: item.sku,
      productName: item.productName,
      supplier: `${item.supplierId}-${item.supplierName}`,
      priceAfterVat: Number(item.priceAfterVat),
      vat: `${item.vatId}-${item.vatName}`,
      price: Number(item.price),
      start: moment(item.start).tz(TIMEZONE_VN).format('DD-MM-YYYY'),
      end: item.end ? moment(item.end).tz(TIMEZONE_VN).format('DD-MM-YYYY') : 'Không giới hạn',
    }, EXPORT_PURCHASING_PRICE_MAPPING));

    return formatted;
  }

  async findApplicablePrice(platformId: number, filter: FilterPriceDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    return this.priceRepository.findApplicablePrice(platformId, filter);
  }
}
