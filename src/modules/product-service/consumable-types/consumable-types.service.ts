import { Injectable } from '@nestjs/common';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { BaseException } from '@n-exceptions';
import { CategoryType } from '@prisma/client';
import { ConsumableTypesRepository } from './consumable-types.repository';
import { FilterConsumableTypeParams } from './dto/filter-consumable-types.dto';
import { CreateConsumableTypeDto } from './dto/create-consumable-type.dto';
import { UpdateConsumableTypeDto } from './dto/update-consumable-type.dto';
import { CategoriesRepository } from '../categories/categories.repository';

@Injectable()
export class ConsumableTypesService {
  constructor(
    private readonly consumableTypesRepository: ConsumableTypesRepository,
    private readonly categoriesRepository: CategoriesRepository,
  ) { }

  async findAll(
    platformId: number,
    filter: FilterConsumableTypeParams,
  ) {
    return this.consumableTypesRepository.findAll(platformId, filter);
  }

  async findPaginated(
    platformId: number,
    filter: FilterConsumableTypeParams,
  ) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.consumableTypesRepository.findAll(platformId, filter);
    const count = await this.consumableTypesRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async create(platformId: number, data: CreateConsumableTypeDto) {
    const { consumerUnitId } = data;

    const foundCategory = await this.categoriesRepository.checkCategoriesExistence([consumerUnitId], platformId, CategoryType.product_consumer_unit);
    if (!foundCategory) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    return this.consumableTypesRepository.create({
      ...data,
      platformId,
    });
  }

  async update(platformId: number, id: number, data: UpdateConsumableTypeDto) {
    const foundConsumableType = await this.consumableTypesRepository.findById(platformId, id);
    if (!foundConsumableType) {
      throw new BaseException(Errors.PRODUCT.CONSUMABLE_TYPE_NOT_FOUND);
    }

    const { name, consumerUnitId } = data;

    if (name) {
      const foundConsumableTypeByName = await this.consumableTypesRepository.findByName(platformId, name);
      if (foundConsumableTypeByName && foundConsumableTypeByName.id !== id) {
        throw new BaseException(Errors.PRODUCT.CONSUMABLE_TYPE_ALREADY_EXISTS);
      }
    }

    if (consumerUnitId) {
      const foundCategory = await this.categoriesRepository.checkCategoriesExistence([consumerUnitId], platformId, CategoryType.product_consumer_unit);
      if (!foundCategory) {
        throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
      }
    }

    return this.consumableTypesRepository.update(platformId, id, {
      ...data,
    });
  }
}
