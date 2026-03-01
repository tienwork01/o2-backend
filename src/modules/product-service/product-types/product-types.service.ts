import { Injectable } from '@nestjs/common';
import { ProductTypeRepository } from './product-types.repository';

@Injectable()
export class ProductTypeService {
  constructor(
    private readonly productTypeRepository: ProductTypeRepository,
  ) { }

  async findAll(platformId: number) {
    return this.productTypeRepository.findAll(platformId);
  }
}
