import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import moment from 'moment-timezone';
import { PurchasingConfigurationType } from '@n-database/kysely/enums';
import { SortOrder } from '@n-constants';
import { FilterStockLimitParams, StockLimitSortBy } from './dtos/filter-stock-limit.dto';
import { ConfigurationRepository } from '../configurations/configuration.repository';

@Injectable()
export class StockLimitRepository {
  constructor(
    private readonly configurationRepository: ConfigurationRepository,
    private readonly prismaService: PrismaService,
  ) { }

  async getData(platformId: number, filter: FilterStockLimitParams, page: number, pageSize: number) {
    const {
      date, warehouseIds, search, status, sortBy = StockLimitSortBy.SELLABLE_DAYS, sortDirection = SortOrder.DESC,
    } = filter;

    const minimumProjectedNumberOfDaysToPurchase =
      (await this.findLatest(platformId, PurchasingConfigurationType.MINIMUM_PROJECTED_NUMBER_OF_DAYS_TO_PURCHASE)).value;

    const data = await this.prismaService.purchasingServiceStockLimit.findMany({
      where: {
        platformId,
        ...(date && { date }),
        ...(warehouseIds?.length && { warehouseId: { in: warehouseIds } }),
        ...(search && { OR: [{ productName: { contains: search, mode: 'insensitive' } }, { sku: { contains: search, mode: 'insensitive' } }] }),
        ...(status === 'INSTOCK' &&
        {
          OR: [
            { sellableDays: { gte: minimumProjectedNumberOfDaysToPurchase } },
            { sellableDays: null },
          ],
        }
        ),
        ...(status === 'OUTSTOCK' && { sellableDays: { lt: minimumProjectedNumberOfDaysToPurchase, not: null } }),
      },
      orderBy: {
        [sortBy]: sortDirection,
      },
      include: {
        warehouse: true,
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return data.map((item) => ({
      ...item,
      warehouseId: item.warehouse.id,
      warehouseColor: item.warehouse.color,
      warehouseName: item.warehouse.name,
    }));
  }

  async countAll(platformId: number, filter: FilterStockLimitParams) {
    const {
      date, warehouseIds, search, status,
    } = filter;

    const minimumProjectedNumberOfDaysToPurchase =
      (await this.findLatest(platformId, PurchasingConfigurationType.MINIMUM_PROJECTED_NUMBER_OF_DAYS_TO_PURCHASE)).value;

    return this.prismaService.purchasingServiceStockLimit.count({
      where: {
        platformId,
        ...(date && { date }),
        ...(warehouseIds?.length && { warehouseId: { in: warehouseIds } }),
        ...(search && { OR: [{ productName: { contains: search, mode: 'insensitive' } }, { sku: { contains: search, mode: 'insensitive' } }] }),
        ...(status === 'INSTOCK' && {
          OR: [
            { sellableDays: { gte: minimumProjectedNumberOfDaysToPurchase } },
            { sellableDays: null },
          ],
        }),
        ...(status === 'OUTSTOCK' && { sellableDays: { lt: minimumProjectedNumberOfDaysToPurchase, not: null } }),
      },
    });
  }

  async getByDate(platformId: number, date: Date) {
    return this.prismaService.purchasingServiceStockLimit.findMany({
      where: {
        platformId,
        date,
      },
    });
  }

  async calculateTotalSoldQuantity(date: Date, numberOfDays: number) {
    const endDate = moment(date).endOf('day').toDate();
    const startDate = moment(date).subtract(numberOfDays, 'days').startOf('day').toDate();

    const result = await this.prismaService.purchasingServiceStockLimit.groupBy({
      by: ['warehouseId', 'productId'],
      where: {
        date: {
          gte: startDate,
          lte: endDate,
        },
        isActive: true,
      },
      _sum: {
        soldQuantity: true,
      },
    });

    return result.map((item) => ({
      warehouseId: item.warehouseId,
      productId: item.productId,
      totalSoldQuantity: item._sum.soldQuantity || 0,
    }));
  }

  async findLatest(platformId: number, type: PurchasingConfigurationType) {
    return this.configurationRepository.findLatest(platformId, type);
  }
}
