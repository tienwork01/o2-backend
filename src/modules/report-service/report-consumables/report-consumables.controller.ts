import { Permission } from '@n-constants';

import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Controller, Get, Injectable, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterReportConsumablesDto } from './dto/filter-report-consumables.dto';
import { ReportConsumablesService } from './report-consumables.service';

@Controller('report-consumables')
@ApiTags('Report Consumables')
@Injectable()
export class ReportConsumablesController {
  constructor(private readonly reportConsumablesService: ReportConsumablesService) {}

  @Get()
  @Permissions([Permission.VIEW_CONSUMABLES_REPORT])
  @AuthClaims()
  async reportProductConsumables(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterReportConsumablesDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const { page, pageSize } = pagination;
    return this.reportConsumablesService.reportProductConsumables(
      user.platformId,
      filter,
      page,
      pageSize,
    );
  }

  @Get('export')
  @Permissions([Permission.EXPORT_CONSUMABLES_REPORT])
  @AuthClaims()
  async exportConsumablesReport(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterReportConsumablesDto,
  ) {
    return this.reportConsumablesService.exportConsumablesReport(
      user.platformId,
      filter,
    );
  }
}
