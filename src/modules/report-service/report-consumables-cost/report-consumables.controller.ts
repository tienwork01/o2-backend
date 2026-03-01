import { COMMON_CONSTANT, Permission } from '@n-constants';
import { Response } from 'express';

import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Controller, Get, Injectable, Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SseHeader } from '@n-decorators/sse-decorator';
import { from } from 'rxjs';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { ReportConsumablesService } from './report-consumables.service';
import { FilterReportConsumablesDto } from './dto/filter-report-consumables.dto';

@Controller('report-consumables-cost')
@ApiTags('Report Consumables Cost')
@Injectable()
export class ReportConsumablesController {
  constructor(
    private readonly reportConsumablesService: ReportConsumablesService,
    private readonly streamingService: StreamingService,
  ) {}

  @Get()
  @Permissions([Permission.VIEW_CONSUMABLES_COST_REPORT])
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
  @SseHeader()
  @Permissions([Permission.EXPORT_CONSUMABLES_COST_REPORT])
  @AuthClaims()
  async exportConsumablesReport(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportConsumablesDto,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportConsumablesService.exportConsumablesReport(user.platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }
}
