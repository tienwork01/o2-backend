/* eslint-disable no-restricted-syntax */
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse, parseToISODate } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import moment from 'moment-timezone';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { CategoriesRepository } from '../categories/categories.repository';
import { ProductRepository } from '../products/products.repository';
import { VatRepository } from '../vat/vat.repository';
import {
  CreateProductPriceDto,
  ImportProductPriceParams, ImportProductPriceResponse,
} from './dto/create-product-price.dto';
import { FilterPriceDto } from './dto/filter-product-price.dto';
import { ProductPriceRepository } from './product-price.repository';

type Creator = { creatorId: number, creatorName: string };

@Injectable()
export class ProductPriceService {
  constructor(
    private readonly productPriceRepository: ProductPriceRepository,
    private readonly productRepository: ProductRepository,
    private readonly categoryRepository: CategoriesRepository,
    private readonly vatRepository: VatRepository,
  ) { }

  async create(platformId: number, creator: Creator, data: CreateProductPriceDto) {
    // --------------------------- Validate ---------------------------
    const timeZone = 'Asia/Ho_Chi_Minh';
    const momentDateTime = moment.tz(timeZone).startOf('day');

    if (moment(data.start).isBefore(momentDateTime, 'day') ||
      (data.end && (
        moment(data.start).isAfter(data.end, 'day') ||
        momentDateTime.isAfter(data.end, 'day')
      ))
    ) {
      throw new BaseException(Errors.PRODUCT.PRICE_TIME_INVALID);
    }

    if (!data.end && moment(data.start).isBefore(momentDateTime)) {
      throw new BaseException(Errors.PRODUCT.PRICE_START_AFTER_TODAY);
    }

    const isBrandIdExisted = await this.categoryRepository.checkCategoriesExistence(
      [data.branchId],
      platformId,
      'branch',
    );
    if (!isBrandIdExisted) {
      throw new BaseException(Errors.PRODUCT.BRANCH_NOT_FOUND);
    }

    const isCustomerGroupExisted = await this.categoryRepository.checkCategoriesExistence(
      [data.customerGroupId],
      platformId,
      'customer_group',
    );
    if (!isCustomerGroupExisted) {
      throw new BaseException(Errors.PRODUCT.CUSTOMER_GROUP_NOT_FOUND);
    }

    const isVatExisted = await this.vatRepository.findById(platformId, data.vatId);
    if (!isVatExisted) {
      throw new BaseException(Errors.PRODUCT.VAT_NOT_FOUND);
    }

    const product = await this.productRepository.getProductById(platformId, data.productId);
    if (!product) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
    }

    // --------------------------- Create record ------------------------------
    const overlappingProductPriceIds = (await this.productPriceRepository.overlappingProductPriceIds(
      platformId,
      data.branchId,
      data.customerGroupId,
      data.productId,
      data.start,
      data.end,
    )).map((item) => item.id);

    // Strict mode
    if (data.mode === 'strict') {
      if (!!overlappingProductPriceIds && overlappingProductPriceIds.length > 0) {
        throw new BaseException(Errors.PRODUCT.PRICE_OVERLAPPING);
      }

      delete data.mode;

      return this.productPriceRepository.createWithStrictMode({
        ...data,
        ...creator,
        platformId,
      });
    }

    // Override mode
    delete data.mode;
    return this.productPriceRepository.createWithOverrideMode(
      {
        ...data,
        ...creator,
        platformId,
      },
      overlappingProductPriceIds,
    );
  }

  async createMany(platformId: number, creator: Creator, data: ImportProductPriceParams[]) {
    const successData: ImportProductPriceResponse[] = [];
    const errorData: ImportProductPriceParams[] = [];

    for await (const item of data) {
      try {
        const {
          productSku, branchId, customerGroupId, vatId, originalPrice, sellingPrice, start,
        } = item;
        if (
          !productSku ||
          !branchId ||
          !vatId ||
          !customerGroupId ||
          !start ||
          originalPrice == null || originalPrice < 0 ||
          sellingPrice == null || sellingPrice < 0
        ) {
          throw new BaseException(Errors.INVALID_INPUT);
        }

        const product = await this.productRepository.getProductBySku(item.productSku);
        if (!product) {
          throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
        }

        const createdProductPrice = await this.create(platformId, creator, {
          productId: product.id,
          branchId: item.branchId,
          customerGroupId: item.customerGroupId,
          vatId: item.vatId,
          originalPrice: item.originalPrice,
          sellingPrice: item.sellingPrice,
          start: item.start ? parseToISODate(item.start, 'from') : undefined,
          end: item.end ? parseToISODate(item.end, 'to') : undefined,
          isActive: item.isActive,
          mode: item.mode,
        });

        const successProductPrice = await this.productPriceRepository.findOne(platformId, createdProductPrice.id);

        successData.push(successProductPrice);
      } catch (error) {
        errorData.push({
          ...item,
          start: item.start ? moment(item.start).tz(TIMEZONE_VN).format(COMMON_CONSTANT.DISPLAY_DATE_FORMAT) : undefined,
          end: item.end ? moment(item.end).tz(TIMEZONE_VN).format(COMMON_CONSTANT.DISPLAY_DATE_FORMAT) : undefined,
          errorMessage: error?.response?.message,
        });
      }
    }

    return { successData, errorData };
  }

  async findAll(
    platformId: number,
    filter: FilterPriceDto & PaginationParamsDto,
  ) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.productPriceRepository.findAll(platformId, filter);
    const { count } = await this.productPriceRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async findOne(platformId: number, id: number) {
    return this.productPriceRepository.findOne(platformId, id);
  }

  async toggleActive(platformId: number, ids: number[], isActive: boolean, mode: 'override' | 'strict') {
    return this.productPriceRepository.toggleActive(platformId, ids, isActive, mode);
  }

  async export(platformId: number, filter: FilterPriceDto) {
    const data = await this.productPriceRepository.findAll(platformId, filter, true);

    return data;
  }

  async getForTemplate(platformId: number) {
    const productPrices = await this.productPriceRepository.getForTemplate(platformId);
    const branches = await this.categoryRepository.getForTemplate(platformId, CategoryType.branch);
    const customerGroups = await this.categoryRepository.getForTemplate(platformId, CategoryType.customer_group);
    const vats = await this.vatRepository.getForTemplate(platformId);
    return {
      productPrices,
      branches,
      customerGroups,
      vats,
    };
  }

  async findHighestPricesByProductIds(platformId: number, productIds: number[]) {
    return this.productPriceRepository.findHighestPricesByProductIds(platformId, productIds);
  }

  async findByIds(platformId: number, ids: number[]) {
    if (!ids || ids.length === 0) {
      return [];
    }
    return this.productPriceRepository.findByIds(platformId, ids);
  }
}
