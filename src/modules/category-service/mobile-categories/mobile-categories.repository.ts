import { Injectable } from '@nestjs/common';
import { CategoryType } from '@prisma/client';

import { PrismaService } from '@n-database/prisma/prisma.service';

interface IConstBaseParams {
  platformId: number;
}

interface IFilterParams {
  type?: CategoryType;
}

type IFindListCategoryParams = IConstBaseParams & IFilterParams;

@Injectable()
export class MobileCategoriesRepository {
  constructor(private readonly prisma: PrismaService) { }

  getCategories(filter: IFindListCategoryParams) {
    const { platformId, type } = filter;
    return this.prisma.cateServiceCategory.findMany({
      where: {
        platformId,
        ...(type ? { categoryType: type } : {}),
      },
    });
  }
}
