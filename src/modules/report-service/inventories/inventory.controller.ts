import { COMMON_CONSTANT, Permission } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Controller, Get, Injectable, Query, Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { from } from 'rxjs';
import { Response } from 'express';
import moment from 'moment-timezone';
import { InventoryService } from './inventory.service';
import { FilterInventoryDto } from './dtos/filter-inventory.dto';
import { StreamingService } from '../../shared-service/streaming/streaming.service';
import { SseHeader } from '../../../decorators/sse-decorator';
import { GetDetailInventoryDto } from './dtos/detail-inventory.dto';

@Controller('reports/inventories')
@ApiTags('Report')
@Injectable()
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get('detail')
  @Permissions([Permission.GET_DETAIL_INVENTORY_REPORT])
  @AuthClaims()
  async getDetailReport(
    @GetUser() user: GetUserDto,
    @Query() filter: GetDetailInventoryDto,
  ) {
    return this.inventoryService.getDetailInventory(user.platformId, filter);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_INVENTORY_REPORT])
  @AuthClaims()
  async exportReportInventory(
    @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterInventoryDto,
  ) {
    delete filter.page;
    delete filter.pageSize;
    const newFilter = await this.inventoryService.preExport(user.platformId, filter);

    const createFetchFunc = (offset: number) => from(this.inventoryService.export(newFilter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get()
  @Permissions([Permission.GET_INVENTORY_REPORT])
  @AuthClaims()
  async reportInventory(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterInventoryDto,
  ) {
    return this.inventoryService.findAll(user.platformId, filter);
  }

  @Get('barcode-job-status')
  @Permissions([Permission.GET_INVENTORY_REPORT])
  @AuthClaims()
  async getBarcodeJobStatus(
    @GetUser() user: GetUserDto,
    @Query('date') date: string,
  ) {
    const dateKey = date ? moment.tz(date, TIMEZONE_VN).format('YYYY-MM-DD') : moment.tz(TIMEZONE_VN).format('YYYY-MM-DD');
    return this.inventoryService.checkBarcodeJobStatus(user.platformId, dateKey);
  }
}
