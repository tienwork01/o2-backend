import { Injectable } from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { CategoriesRepository } from './categories.repository';

@Injectable()
export class CategoriesServices {
  constructor(private readonly categoriesRepository: CategoriesRepository) {}

  async checkValidCategories(platformId: number, categoryIds: number[], type: CategoryType) {
    const existedSetting = await this.categoriesRepository.checkCategoriesExistence(categoryIds, platformId, type);

    if (!existedSetting) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }
  }

  async getCategories(platformId: number, type: CategoryType) {
    const categories = await this.categoriesRepository.getCategories(platformId, type);

    return categories;
  }
}
