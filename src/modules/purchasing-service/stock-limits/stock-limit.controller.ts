import {
  Controller,
  Get,
  Inject,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GetUser, AuthClaims, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { CACHE_CONSTANT, Permission } from '@n-constants';
import moment from 'moment-timezone';
import { PurchasingConfigurationType } from '@n-database/kysely/enums';
import { StockLimitService } from './stock-limit.service';
import { FilterStockLimitDto } from './dtos/filter-stock-limit.dto';
import { ConfigurationService } from '../configurations/configuration.service';

@Controller('stock-limits')
@ApiTags('Stock Limits')
export class StockLimitController {
  constructor(
    private readonly stockLimitService: StockLimitService,
    private readonly configurationService: ConfigurationService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  @Get()
  @Permissions([Permission.GET_STOCK_LIMITS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterStockLimitDto,
  ) {
    const { platformId } = user;

    if (filter.date) {
      return this.stockLimitService.getData(platformId, filter);
    }

    const cachedDataRaw = await this.cacheManager.get(CACHE_CONSTANT.STOCK_LIMIT);
    let cachedData: { data: any; createdAt: Date } | null = null;

    if (cachedDataRaw) {
      try {
        cachedData = JSON.parse(cachedDataRaw as string);

        // Nếu cachedData không có createdAt, coi như không có cache và cần generate mới
        if (!cachedData?.createdAt) {
          cachedData = null;
        }
      } catch (error) {
        cachedData = null;
      }
    }

    // Nếu không có cache hoặc cache bị lỗi, generate lại dữ liệu mới
    if (!cachedData) {
      const newData = await this.stockLimitService.generateAndCacheData(platformId);
      return this.stockLimitService.filterData(platformId, filter, {
        data: newData,
        createdAt: new Date(),
      });
    }

    const { createdAt } = cachedData;
    const configuration = await this.configurationService.findLatest(
      platformId,
      PurchasingConfigurationType.NUMBER_OF_DAYS_TO_CALCULATE_SALES_SPEED,
    );

    // Nếu cache cũ hơn configuration, regenerate data
    if (moment(createdAt).isBefore(moment(configuration.createdAt))) {
      const newData = await this.stockLimitService.generateAndCacheData(platformId);
      return this.stockLimitService.filterData(platformId, filter, {
        data: newData,
        createdAt: new Date(),
      });
    }

    // Trả về dữ liệu cache hợp lệ
    return this.stockLimitService.filterData(platformId, filter, cachedData);
  }
}
