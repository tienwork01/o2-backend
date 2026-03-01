import { Injectable } from '@nestjs/common';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { BaseException } from '@n-exceptions';
import { Prisma } from '@prisma/client';
import moment from 'moment';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { SpecialConsumablesRepository } from './special-consumables.repository';
import { FilterSpecialConsumablesParams } from './dto/filter-special-consumables.dto';
import { CreateSpecialConsumableDto } from './dto/create-special-consumable.dto';
import { ProductRepository } from '../products/products.repository';
import { ConsumableTypesRepository } from '../consumable-types/consumable-types.repository';

@Injectable()
export class SpecialConsumablesService {
  constructor(
    private readonly specialConsumablesRepository: SpecialConsumablesRepository,
    private readonly productRepository: ProductRepository,
    private readonly consumableTypesRepository: ConsumableTypesRepository,
  ) { }

  async findAll(
    platformId: number,
    filter: FilterSpecialConsumablesParams,
  ) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.specialConsumablesRepository.findAll(platformId, filter);
    const { count } = await this.specialConsumablesRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async getById(platformId: number, id: number) {
    const found = await this.specialConsumablesRepository.getDetailById(platformId, id);

    if (!found) {
      throw new BaseException(Errors.PRODUCT.SPECIAL_CONSUMABLE_NOT_FOUND);
    }

    return found;
  }

  async create(platformId: number, data: CreateSpecialConsumableDto) {
    await this.validateData(platformId, data);

    const {
      items, startDate, endDate,
    } = data;

    const productIds = [...new Set(data.productIds)];

    const overlappedList = (await this.getOverlappingList(platformId, startDate, endDate, productIds)).map((one) => one.id);

    const createData: Prisma.ProductServiceSpecialConsumableGroupUncheckedCreateInput = {
      platformId,
      startDate,
      endDate,
      products: {
        createMany: {
          data: productIds.map((one) => ({
            platformId,
            productId: one,
          })),
        },
      },
      items: {
        createMany: {
          data: items.map((item) => ({
            platformId,
            consumableTypeId: item.consumableTypeId,
            quantity: item.quantity,
          })),
        },
      },
    };

    await this.specialConsumablesRepository.createOrUpdate(createData, overlappedList);

    return data;
  }

  async update(platformId: number, id: number, data: CreateSpecialConsumableDto) {
    const found = await this.specialConsumablesRepository.findById(platformId, id);

    if (!found) {
      throw new BaseException(Errors.PRODUCT.SPECIAL_CONSUMABLE_NOT_FOUND);
    }

    const {
      items, startDate, endDate,
    } = data;

    const productIds = [...new Set(data.productIds)];

    const overlappedList = (await this.getOverlappingList(platformId, startDate, endDate, productIds, id)).map((one) => one.id);

    const updateData: Prisma.ProductServiceSpecialConsumableGroupUncheckedCreateInput = {
      ...found,
      startDate,
      endDate,
      products: {
        createMany: {
          data: productIds.map((one) => ({
            platformId,
            productId: one,
          })),
        },
      },
      items: {
        createMany: {
          data: items.map((item) => ({
            platformId,
            consumableTypeId: item.consumableTypeId,
            quantity: item.quantity,
          })),
        },
      },
    };

    await this.specialConsumablesRepository.createOrUpdate(updateData, overlappedList, id);

    return data;
  }

  private async validateData(platformId: number, data: CreateSpecialConsumableDto) {
    const {
      productIds, items, startDate, endDate,
    } = data;

    const momentDateTime = moment.tz(TIMEZONE_VN).startOf('day');

    if (moment(startDate).isBefore(momentDateTime, 'day') ||
      (endDate && (
        moment(startDate).isAfter(endDate, 'day') ||
        momentDateTime.isAfter(endDate, 'day')
      ))
    ) {
      throw new BaseException(Errors.PRODUCT.CONSUMABLE_TIME_INVALID);
    }

    const products = await this.productRepository.getListServiceProductByProductIds(platformId, productIds, false);

    if (products.length !== productIds.length) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
    }

    const listConsumableTypes = items.map((item) => item.consumableTypeId);

    const checkConsumableTypesExistence = await this.consumableTypesRepository.checkExistence(platformId, listConsumableTypes);

    if (!checkConsumableTypesExistence) {
      throw new BaseException(Errors.PRODUCT.CONSUMABLE_TYPE_NOT_FOUND);
    }
  }

  private async getOverlappingList(platformId: number, start: Date, end: Date, productIds: number[], id?: number) {
    const possibleOverlappedList = await this.specialConsumablesRepository.findOverlappingSpecialConsumables(platformId, start, end, productIds, id);

    const overlappedList = possibleOverlappedList?.filter((one) => {
      const mappedProductIds = one.products.map((product) => product.productId);

      if (mappedProductIds.length !== productIds.length) return false;

      return [...mappedProductIds].sort().toString() === [...productIds].sort().toString();
    });

    return overlappedList;
  }

  async toggleStatus(platformId: number, id: number, isActive: boolean) {
    const found = await this.specialConsumablesRepository.findById(platformId, id, { products: true });

    if (!found) {
      throw new BaseException(Errors.PRODUCT.SPECIAL_CONSUMABLE_NOT_FOUND);
    }

    if (isActive) {
      const overlappedList = await this.getOverlappingList(platformId, found.startDate, found.endDate, found.products.map((one) => one.productId));

      if ((found.endDate && overlappedList.filter((one) => one.endDate).length > 0)
        || (!found.endDate && overlappedList.length > 0)) {
        throw new BaseException(Errors.PRODUCT.SPECIAL_CONSUMABLE_OVERLAPPED);
      }
    }

    return this.specialConsumablesRepository.updateStatus(platformId, id, isActive);
  }
}
