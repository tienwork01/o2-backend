import { Injectable } from '@nestjs/common';
import { Prisma, VisitType } from '@prisma/client';
import { sql } from 'kysely';

import { PrismaService } from '@n-database/prisma/prisma.service';
import { updateMultiLineValue } from '@n-utils/prisma.util';

type UpdateQuantityValues =
  [platform_id: number, product_service_id: number, branch_id: number, title_id: number, visit_type: VisitType, quantity: number];

@Injectable()
export class ProductServiceVisitTypesRepository {
  constructor(private readonly prisma: PrismaService) { }

  async getExistingProductServiceVisitTypes(
    platformId: number,
    productServiceIds: number[],
    branchIds: number[],
    titleIds: number[],
    visitTypes: VisitType[],
  ) {
    return this.prisma.categoryServiceProductServiceVisitType.findMany({
      where: {
        platformId,
        productServiceId: { in: productServiceIds },
        branchId: { in: branchIds },
        titleId: { in: titleIds },
        visitType: { in: visitTypes },
      },
    });
  }

  async insertManyProductServiceVisitTypes(
    data: Prisma.CategoryServiceProductServiceVisitTypeCreateManyInput[],
  ) {
    return this.prisma.categoryServiceProductServiceVisitType.createMany({
      data,
    });
  }

  async updateProductServiceVisitTypeQuantities(values: UpdateQuantityValues[]) {
    await updateMultiLineValue<UpdateQuantityValues>(
      this.prisma,
      'category_service_product_service_visit_types',
      'quantity',
      ['platform_id', 'product_service_id', 'branch_id', 'title_id', 'visit_type'],
      values,
      ['visit_type']
    );
  }

  async getProductServiceVisitTypesByProduct(
    platformId: number,
    productServiceId: number,
    branchId: number,
  ) {
    const visitTypesSubquery = sql<{ visit_type: VisitType }>`
      (
        SELECT unnest(ARRAY[${sql.join(
    Object.values(VisitType).map((type) => sql`${type}`),
  )}]::"VisitType"[]) AS visit_type
      )
    `;

    return this.prisma.kysely
      .selectFrom('categoryServiceProductServiceTitles as pst')
      .innerJoin(
        'categoryServiceCategories as title',
        'title.id',
        'pst.titleId',
      )
      .innerJoin(visitTypesSubquery.as('vt_enum'), (join) => join.onTrue())
      .leftJoin(
        'categoryServiceProductServiceVisitTypes as vt',
        (join) => join
          .onRef('vt.titleId', '=', 'pst.titleId')
          .onRef('vt.productServiceId', '=', 'pst.productServiceId')
          .on('vt.branchId', '=', branchId)
          .onRef('vt.visitType', '=', 'vt_enum.visit_type')
          .on('vt.platformId', '=', platformId)
          .on('vt.isActive', '=', true),
      )
      .select((eb) => [
        'pst.titleId',
        eb.ref('title.name').as('titleName'),
        eb.ref('title.color').as('titleColor'),
        eb.ref('vt_enum.visit_type').as('visitType'),
        'vt.quantity',
      ])
      .where('pst.platformId', '=', platformId)
      .where('pst.productServiceId', '=', productServiceId)
      .where('pst.isActive', '=', true)
      .execute();
  }
}
