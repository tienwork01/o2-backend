import { LOYALTY_POINT_TRANSACTION_TYPES } from '@n-constants';
import { EXPORT_LOYALTY_TRANSACTIONS_MAPPING } from '@n-constants/mapping.constant';
import { makePaginationResponse } from '@n-utils';
import { mapKeys } from '@n-utils/map-key.util';
import { Injectable } from '@nestjs/common';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import moment from 'moment-timezone';
import { CreateLoyaltyPointTransactionDto } from './dtos/create-loyalty-point-transaction.dto';
import { FilterLoyaltyPointTransactionDto, ExportLoyaltyPointTransactionParams } from './dtos/filter-loyalty-point-transactions.dto';
import { LoyaltyPointTransactionsRepository } from './loyalty-point-transactions.repository';

@Injectable()
export class LoyaltyPointTransactionsService {
  constructor(
    private readonly loyaltyPointTransactionsRepository: LoyaltyPointTransactionsRepository,
  ) { }

  async getListLoyaltyPointTransactions(platformId: number, filter: FilterLoyaltyPointTransactionDto) {
    const { page, pageSize } = filter;
    const data = await this.loyaltyPointTransactionsRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.loyaltyPointTransactionsRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async export(platformId: number, filter: ExportLoyaltyPointTransactionParams, limit: number, offset: number) {
    const data = await this.loyaltyPointTransactionsRepository.export(
      platformId,
      { ...filter, limit, offset },
    );

    const formatted = data.map((item) => mapKeys({
      customerId: item.customerId,
      customerName: item.customerName,
      tierName: item.tierName,
      orderCode: item.orderCode,
      accumulatedPoint: item.accumulatedPoint,
      loyaltyPoint: item.loyaltyPoint,
      type: LOYALTY_POINT_TRANSACTION_TYPES[item.type],
      createdAt: moment(item.createdAt).tz(TIMEZONE_VN).format('HH:mm DD/MM/YYYY'),
    }, EXPORT_LOYALTY_TRANSACTIONS_MAPPING));

    return formatted;
  }

  async create(platformId: number, data: CreateLoyaltyPointTransactionDto) {
    const result = await this.loyaltyPointTransactionsRepository.create({
      platformId,
      ...data,
    });

    return result;
  }

  async deleteById(platformId: number, id: number) {
    return this.loyaltyPointTransactionsRepository.deleteById(platformId, id);
  }
}
