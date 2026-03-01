import { Injectable } from '@nestjs/common';

import { OrderType } from '@prisma/client';
import { PaginationParamsDto } from '@n-dtos';
import { makePaginationResponse } from '@n-utils';
import { MobileOrderRepository } from './mobile-order.repositorty';

@Injectable()
export class MobileOrderService {
  constructor(
    private readonly mobileOrderRepository: MobileOrderRepository,
  ) { }

  async getListSOByVisitId(platformId: number, visitId: number, filter: PaginationParamsDto) {
    const result = await this.mobileOrderRepository.getListOrdersByVisitId(platformId, visitId, filter, OrderType.SO);
    return makePaginationResponse(result, filter.page, filter.pageSize, 0);
  }

  async getListSORByVisitId(platformId: number, visitId: number, filter: PaginationParamsDto) {
    const result = await this.mobileOrderRepository.getListOrdersByVisitId(platformId, visitId, filter, OrderType.SOR);
    return makePaginationResponse(result, filter.page, filter.pageSize, 0);
  }
}
