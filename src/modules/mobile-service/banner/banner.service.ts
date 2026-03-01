import { Injectable } from '@nestjs/common';
import { makePaginationResponse } from '@n-utils';

import { COMMON_CONSTANT } from '@n-constants';
import { BannerRepository } from './banner.repository';
import { FilterBannerImageDto } from './dtos/filter-banner.dto';
import { CreateBannerImage } from './dtos/create-banner.dto';

@Injectable()
export class BannerService {
  constructor(private readonly bannerRepository: BannerRepository) { }

  async findAll(platformId: number, filter: FilterBannerImageDto) {
    const pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;
    filter.page = page;
    filter.pageSize = pageSize;

    const data = await this.bannerRepository.findAll(platformId, filter);
    const { count } = await this.bannerRepository.count(platformId, filter);

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async create(platformId: number, data: CreateBannerImage) {
    return this.bannerRepository.create({
      platformId,
      ...data,
    });
  }
}
