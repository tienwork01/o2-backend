import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { CategoriesRepository } from './categories/categories.repository';

@Controller()
export class CategoryServiceGrpcController {
  constructor(
    private readonly categoriesRepository: CategoriesRepository,
  ) { }

  @GrpcMethod('CategoryServices', 'getProductServiceTitles')
  async getProductServiceTitles(payload: { platformId: number, productServiceId: number }) {
    const { platformId, productServiceId } = payload;

    if (!platformId || !productServiceId) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const productServiceTitles = await this.categoriesRepository.getProductServiceTitles(platformId, productServiceId);
    return { productServiceTitles };
  }
}
