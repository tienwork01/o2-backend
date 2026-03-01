import { EXPORT_CONSUMABLES_COST_REPORT_MAPPING } from '@n-constants/mapping.constant';
import { makePaginationResponse } from '@n-utils';
import { mapKeys } from '@n-utils/map-key.util';
import { Injectable } from '@nestjs/common';
import { FilterReportConsumablesDto, FilterReportConsumablesParams } from './dto/filter-report-consumables.dto';
import { ReportConsumablesRepository } from './report-consumables.repository';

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

    return {
      ...makePaginationResponse(data, page, pageSize, Number(total.total)),
      totalCost: Number(total.totalCost),
    };
  }

  async exportConsumablesReport(platformId: number, filter: FilterReportConsumablesDto, limit: number, offset: number) {
    const data = await this.reportConsumablesRepository.exportConsumablesReport(platformId, filter, limit, offset);

    const result = data.map((item) => mapKeys(item, EXPORT_CONSUMABLES_COST_REPORT_MAPPING));

    return result;
  }
}
