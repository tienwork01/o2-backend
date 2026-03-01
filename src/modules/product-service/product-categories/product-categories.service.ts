import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Injectable } from '@nestjs/common';
import { Service } from './dto/service.dto';
import { ProductCategoryRepository } from './product-categories.repository';

@Injectable()
export class ProductCategoriesService {
  constructor(
    private readonly productCategoryRepo: ProductCategoryRepository,
  ) {}

  async createCategory(input: Service.CreateCategoryParams) {
    const {
      name, platformId, parentId, isActive,
    } = input;

    await this.checkDuplicateCategoryName(
      platformId,
      parentId,
      name,
    );

    await this.validateCategoryParent(parentId, platformId, isActive);

    const createdCategory = await this.productCategoryRepo.create({
      name,
      parentId,
      platformId,
      isActive,
    });

    return createdCategory;
  }

  async updateCategory(input: Service.UpdateCategoryParams) {
    const {
      id, platformId, name, parentId, isActive,
    } = input;

    const currentCategory = await this.productCategoryRepo.findById(id, platformId);
    if (!currentCategory) {
      throw new BaseException(Errors.PRODUCT.CATEGORY_NOT_FOUND);
    }

    await this.validateCategoryParent(parentId, platformId, isActive);

    // check category name existed
    if (currentCategory.name !== name || currentCategory.parentId !== parentId) {
      await this.checkDuplicateCategoryName(
        platformId,
        parentId,
        name,
      );
    }

    const updatedCategory = await this.productCategoryRepo.update({
      id,
      platformId,
      name,
      parentId,
      isActive,
    });

    return updatedCategory;
  }

  async getCategories(
    params: Service.GetProductCategoriesParams,
  ): Promise<Service.ProductCategory[]> {
    const { platformId, parentId, isActive } = params;

    if (parentId) {
      await this.checkCategoryExists(parentId, platformId, isActive);
    }

    const categories = await this.productCategoryRepo.findSiblingsByParentId(
      platformId,
      parentId,
      isActive,
    );

    return categories;
  }

  async checkCategoryExists(id: number, platformId: number, isActive?: boolean) {
    const isExisted = await this.productCategoryRepo.checkCategoryExists(
      id,
      platformId,
      isActive,
    );
    if (!isExisted) {
      throw new BaseException(Errors.PRODUCT.CATEGORY_NOT_FOUND);
    }
  }

  async checkDuplicateCategoryName(
    platformId: number,
    parentId: number | null,
    name: string,
  ) {
    const isExisted = await this.productCategoryRepo.checkCategoryNameExists(
      platformId,
      parentId,
      name,
    );

    if (isExisted) {
      throw new BaseException(Errors.PRODUCT.CATEGORY_NAME_DUPLICATED);
    }
  }

  async validateCategoryParent(
    parentId: number | null,
    platformId: number,
    childStatus?: boolean,
  ) {
    if (!parentId) {
      return;
    }

    // check parent category existed
    const nextParent = await this.productCategoryRepo.findById(parentId, platformId);
    if (!nextParent) {
      throw new BaseException(Errors.PRODUCT.PARENT_CATEGORY_NOT_FOUND);
    }

    // check parent is active
    if (!nextParent.isActive && childStatus) {
      throw new BaseException(Errors.PRODUCT.PARENT_CATEGORY_INACTIVE);
    }
  }

  async getListProductCategoryByIds(platformId: number, ids: number[]) {
    const categories = await this.productCategoryRepo.findByIds(platformId, ids);
    return categories;
  }
}
