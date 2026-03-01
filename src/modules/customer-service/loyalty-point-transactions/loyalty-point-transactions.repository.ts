import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { sql } from 'kysely';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterLoyaltyPointTransactionDto, ExportLoyaltyPointTransactionParams } from './dtos/filter-loyalty-point-transactions.dto';

@Injectable()
export class LoyaltyPointTransactionsRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  private queryFilter(platformId: number, filter: FilterLoyaltyPointTransactionDto, isExport: boolean = false) {
    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    return prisma.kysely.selectFrom('customerServiceLoyaltyPointTransactions as transactions')
      .leftJoin('customerServiceCustomers as customers', 'customers.id', 'transactions.customerId')
      .leftJoin('customerServiceTiers as tiers', 'tiers.id', 'transactions.tierId')
      .where('transactions.platformId', '=', platformId)
      .where('transactions.isActive', '=', true)
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('customers.name', 'ilike', `%${filter.search}%`),
          eb('customers.phone', 'ilike', `%${filter.search}%`),
          ...(!Number.isNaN(Number(filter.search)) ? [eb('customers.id', '=', Number(filter.search))] : []),
        ])))
      .$if(!!filter.tierIds && filter.tierIds.length > 0, (qb) =>
        qb.where('transactions.tierId', 'in', filter.tierIds))
      .$if(!!filter.types && filter.types.length > 0, (qb) =>
        qb.where(sql<string>`CAST(transactions.type AS TEXT)`, 'in', filter.types))
      .$if(!!filter.from, (qb) =>
        qb.where('transactions.createdAt', '>=', filter.from))
      .$if(!!filter.to, (qb) =>
        qb.where('transactions.createdAt', '<=', filter.to));
  }

  async findAll(platformId: number, filter: FilterLoyaltyPointTransactionDto, isExport: boolean = false) {
    const {
      page,
      pageSize,
    } = filter;

    return this.queryFilter(platformId, filter, isExport)
      .selectAll('transactions')
      .select([
        'tiers.name as tierName',
        'tiers.color as tierColor',
        'customers.name as customerName',
        'customers.phone as customerPhone',
        'customers.email as customerEmail',
      ])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      .orderBy('transactions.createdAt', SortOrder.DESC)
      .execute();
  }

  async count(platformId: number, filter: FilterLoyaltyPointTransactionDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<number>('transactions.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async create(data: Prisma.CustomerServiceLoyaltyPointTransactionUncheckedCreateInput) {
    return this.txHost.tx.customerServiceLoyaltyPointTransaction.create(
      { data },
    );
  }

  async deleteById(platformId: number, id: number) {
    return this.txHost.tx.customerServiceLoyaltyPointTransaction.delete({
      where: {
        id,
        platformId,
      },
    });
  }

  async export(platformId: number, filter: ExportLoyaltyPointTransactionParams) {
    const { limit, offset } = filter;

    return this.queryFilter(platformId, filter, true)
      .selectAll('transactions')
      .select([
        'tiers.name as tierName',
        'tiers.color as tierColor',
        'customers.name as customerName',
        'customers.phone as customerPhone',
        'customers.email as customerEmail',
      ])
      // pagination
      .$if(!!limit, (qb) => qb.limit(limit))
      .$if(!!offset, (qb) => qb.offset(offset))
      .orderBy('transactions.createdAt', SortOrder.DESC)
      .execute();
  }
}
