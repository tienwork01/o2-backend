import { makePaginationResponse } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { ReportConsumablesRepository } from './report-consumables.repository';
import { FilterReportConsumablesDto, FilterReportConsumablesParams } from './dto/filter-report-consumables.dto';

@Injectable()
export class ReportConsumablesService {
  constructor(private readonly reportConsumablesRepository: ReportConsumablesRepository) { }

  async reportProductConsumables(
    platformId: number,
    filter: FilterReportConsumablesParams,
    page: number,
    pageSize: number,
  ) {
    const offset = (page - 1) * pageSize;
    const limit = pageSize;

    const data = await this.reportConsumablesRepository.reportProductConsumables(
      platformId,
      filter,
      limit,
      offset,
    );

    const total = await this.reportConsumablesRepository.countProductConsumables(
      platformId,
      filter,
    );

    const productConsumablesWithConsumerUnit = await this.reportConsumablesRepository.getProductConsumablesWithConsumerUnit(platformId);
    const productConsumablesWithConsumerUnitMap = new Map(productConsumablesWithConsumerUnit.map((item) => [item.productConsumableTypeId, item]));

    const result = data.map((item) => {
      const productConsumable = productConsumablesWithConsumerUnitMap.get(item.productConsumableTypeId);
      return {
        ...item,
        productConsumableTypeName: productConsumable?.productConsumableTypeName,
        consumerUnitId: productConsumable?.consumerUnitId,
        consumerUnitName: productConsumable?.consumerUnitName,
      };
    });

    return makePaginationResponse(result, page, pageSize, total);
  }

  async exportConsumablesReport(platformId: number, filter: FilterReportConsumablesDto) {
    const data = await this.reportConsumablesRepository.exportConsumablesReport(platformId, filter);

    const productConsumablesWithConsumerUnit = await this.reportConsumablesRepository.getProductConsumablesWithConsumerUnit(platformId);
    const productConsumablesWithConsumerUnitMap = new Map(productConsumablesWithConsumerUnit.map((item) => [item.productConsumableTypeId, item]));

    const result = data.map((item) => {
      const productConsumable = productConsumablesWithConsumerUnitMap.get(item.productConsumableTypeId);
      return {
        productConsumableTypeId: item.productConsumableTypeId,
        totalUsed: item.totalUsed || '-',
        totalExported: item.totalExported || '-',
        productConsumableTypeName: productConsumable?.productConsumableTypeName,
        consumerUnitId: productConsumable?.consumerUnitId,
        consumerUnitName: productConsumable?.consumerUnitName,
      };
    });

    return result;
  }
}
