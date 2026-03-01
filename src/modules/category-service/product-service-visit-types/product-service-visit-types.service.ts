import { Injectable } from '@nestjs/common';
import { Prisma, VisitType } from '@prisma/client';
import { ProductServiceVisitTypesRepository } from './product-service-visit-types.repository';
import { UpdateProductServiceVisitTypeDto } from './dto/update-product-service-visit-types.dto';

type UpdateQuantityValues =
  [platform_id: number, product_service_id: number, branch_id: number, title_id: number, visit_type: VisitType, quantity: number];
type ExistingVisitType = Prisma.CategoryServiceProductServiceVisitTypeCreateManyInput & { branchId?: number; titleId?: number; productServiceId?: number; visitType?: VisitType };

@Injectable()
export class ProductServiceVisitTypesService {
  constructor(
    private readonly productServiceVisitTypesRepository: ProductServiceVisitTypesRepository,
  ) { }

  async updateProductServiceVisitTypes(
    platformId: number,
    data: UpdateProductServiceVisitTypeDto[],
  ) {
    const productServiceIds = [...new Set(data.map((item) => item.productServiceId))];
    const branchIds = [...new Set(data.map((item) => item.branchId))];
    const titleIds = [...new Set(data.map((item) => item.titleId))];
    const visitTypes = [...new Set(data.map((item) => item.visitType))];

    const existingRecords = (await this.productServiceVisitTypesRepository.getExistingProductServiceVisitTypes(
      platformId,
      productServiceIds,
      branchIds,
      titleIds,
      visitTypes,
    )) as ExistingVisitType[];

    const updateValues: UpdateQuantityValues[] = [];
    const createValues: Prisma.CategoryServiceProductServiceVisitTypeCreateManyInput[] = [];

    data.forEach((item) => {
      const existing = existingRecords.find(
        (record) =>
          record.productServiceId === item.productServiceId &&
          record.branchId === item.branchId &&
          record.titleId === item.titleId &&
          record.visitType === item.visitType,
      );

      if (existing) {
        updateValues.push([
          platformId,
          item.productServiceId,
          item.branchId,
          item.titleId,
          item.visitType,
          item.quantity,
        ]);
      } else {
        createValues.push({
          platformId,
          productServiceId: item.productServiceId,
          branchId: item.branchId,
          titleId: item.titleId,
          visitType: item.visitType,
          quantity: item.quantity,
        });
      }
    });

    if (updateValues.length) {
      await this.productServiceVisitTypesRepository.updateProductServiceVisitTypeQuantities(updateValues);
    }

    if (createValues.length) {
      await this.productServiceVisitTypesRepository.insertManyProductServiceVisitTypes(createValues);
    }

    return true;
  }

  async getProductServiceVisitTypes(
    platformId: number,
    productServiceId: number,
    branchId: number,
  ) {
    const rows = await this.productServiceVisitTypesRepository.getProductServiceVisitTypesByProduct(
      platformId,
      productServiceId,
      branchId,
    );

    return rows.map((row) => ({
      ...row,
      quantity: row.quantity ?? null,
    }));
  }
}
