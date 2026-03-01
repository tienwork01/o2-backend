import { Injectable } from '@nestjs/common';
import { COMMON_CONSTANT } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { ProductConsumablesRepository } from './product-consumables.repository';
import { FilterProductConsumablesDto, FilterProductConsumablesWithPaginationDto } from './dto/filter-product-consumables.dto';

@Injectable()
export class ProductConsumablesService {
  constructor(
    private readonly productConsumablesRepository: ProductConsumablesRepository,
  ) { }

  async findAll(
    platformId: number,
    filter: FilterProductConsumablesWithPaginationDto,
  ) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.productConsumablesRepository.findAll(platformId, filter);
    const { count } = await this.productConsumablesRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async export(platformId: number, filter: FilterProductConsumablesDto) {
    const data = await this.productConsumablesRepository.findAll(platformId, filter);

    return data;
  }
}
