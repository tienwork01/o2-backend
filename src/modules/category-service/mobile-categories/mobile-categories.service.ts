import { Injectable } from '@nestjs/common';
import { FilterCateDto } from '../categories/dto';
import { MobileCategoriesRepository } from './mobile-categories.repository';

@Injectable()
export class MobileCategoriesService {
  constructor(private readonly mobileCategoriesRepository: MobileCategoriesRepository) {}

  getCategories(platformId: number, filter: FilterCateDto) {
    return this.mobileCategoriesRepository.getCategories({
      platformId,
      ...filter,
    });
  }
}
