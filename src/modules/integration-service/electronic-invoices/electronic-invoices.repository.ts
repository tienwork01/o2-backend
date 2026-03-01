import { PrismaService } from '@n-database/prisma/prisma.service';
import { GetUserDto } from '@n-dtos';
import { Injectable } from '@nestjs/common';
import { IntegrationServiceElectronicInvoice, Prisma } from '@prisma/client';
import { sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { ApproveInvoicesDto } from './dtos/approve-invoices.dto';
import { FilterElectronicInvoicesDto } from './dtos/filter-electronic-invoices.dto';
import { SendInvoicesToMisaDto } from './dtos/send-invoices-to-misa.dto';

@Injectable()
export class ElectronicInvoicesRepository {
  constructor(private readonly prismaService: PrismaService) { }

  queryFilter(platformId: number, filter: FilterElectronicInvoicesDto) {
    return this.prismaService.kysely
      .selectFrom('integrationServiceElectronicInvoices as invoices')
      .where('invoices.platformId', '=', platformId)
      .where('invoices.isActive', '=', true)
      .$if(!!filter.sentByIds, (qb) => qb.where('invoices.sentById', 'in', filter.sentByIds))
      .$if(!!filter.verifiedStatuses, (qb) => qb.where(sql<string>`CAST(invoices.verified_status AS TEXT)`, 'in', filter.verifiedStatuses))
      .$if(!!filter.publishStatus || filter.publishStatus === 0, (qb) => qb.where('invoices.publishStatus', '=', filter.publishStatus))
      .$if(!!filter.invDateFrom, (qb) => qb.where('invoices.invDate', '>=', filter.invDateFrom))
      .$if(!!filter.invDateTo, (qb) => qb.where('invoices.invDate', '<=', filter.invDateTo))
      .$if(!!filter.sentFrom, (qb) => qb.where((eb) => eb.and([eb('invoices.sentAt', '!=', null), eb('invoices.sentAt', '>=', filter.sentFrom)])))
      .$if(!!filter.sentTo, (qb) => qb.where((eb) => eb.and([eb('invoices.sentAt', '!=', null), eb('invoices.sentAt', '<=', filter.sentTo)])))
      .$if(!!filter.branchIds, (qb) => qb.where('invoices.branchId', 'in', filter.branchIds))
      .$if(!!filter.needsPriceAttention && filter.needsPriceAttention.every((one) => one === true), (qb) => qb.where((eb) => eb.exists(
        eb.selectFrom('integrationServiceElectronicInvoiceItems as items')
          .whereRef('items.invoiceId', '=', 'invoices.id')
          .where((eb2) => eb2.or([
            eb2('items.needsPriceAttention', 'in', filter.needsPriceAttention),
            eb2.and([
              eb2('items.amountOc', '!=', 0),
              eb2('items.shouldBeSentToMisa', '=', false),
            ]),
          ])),
      )))
      .$if(!!filter.needsPriceAttention && filter.needsPriceAttention.every((one) => one === false), (qb) => qb.where((eb) => eb.not(
        eb.exists(
          eb.selectFrom('integrationServiceElectronicInvoiceItems as items')
            .whereRef('items.invoiceId', '=', 'invoices.id')
            .where((eb2) => eb2.or([
              eb2('items.needsPriceAttention', 'in', filter.needsPriceAttention),
              eb2.and([
                eb2('items.amountOc', '!=', 0),
                eb2('items.shouldBeSentToMisa', '=', false),
              ]),
            ])),
        ),
      )))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          ...(!Number.isNaN(Number(filter.search)) ? [eb(sql`CAST(invoices.customer_id AS TEXT)`, 'ilike', `%${filter.search}%`)] : []),
          ...(!Number.isNaN(Number(filter.search)) ? [eb(sql`CAST(invoices.order_id AS TEXT)`, 'ilike', `%${filter.search}%`)] : []),
          eb('invoices.customerName', 'ilike', `%${filter.search}%`),
          eb('invoices.orderCode', 'ilike', `%${filter.search}%`),
          eb('invoices.receiverMobile', 'ilike', `%${filter.search}%`),
        ])));
  }

  async findAll(platformId: number, filter: FilterElectronicInvoicesDto) {
    return this.queryFilter(platformId, filter)
      .select((eb) => [
        'invoices.id',
        'invoices.refId',
        'invoices.orderCode',
        'invoices.orderId',
        'invoices.invNo',
        'invoices.customerName',
        'invoices.customerId',
        'invoices.invDate',
        'invoices.verifiedStatus',
        'invoices.publishStatus',
        'invoices.sentAt',
        'invoices.publishDate',
        'invoices.sentById',
        'invoices.sentByName',
        'invoices.invTemplateNo',
        'invoices.totalAmount',
        jsonArrayFrom(
          eb.selectFrom('integrationServiceElectronicInvoiceItems as items')
            .select(['items.description', 'items.needsPriceAttention', 'items.amountOc', 'items.shouldBeSentToMisa'])
            .where('items.isActive', '=', true)
            .whereRef('items.invoiceId', '=', 'invoices.id'),
        ).$notNull().as('items'),
      ])
      .orderBy('invoices.createdAt', 'desc')
      .orderBy('invoices.id', 'desc')
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      .execute();
  }

  async count(platformId: number, filter: FilterElectronicInvoicesDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('invoices.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findById(platformId: number, id: number) {
    return this.prismaService.integrationServiceElectronicInvoice.findUnique({
      where: {
        platformId,
        id,
      },
      include: {
        details: true,
        errorLogs: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }

  async create(data: Prisma.IntegrationServiceElectronicInvoiceCreateInput) {
    return this.prismaService.integrationServiceElectronicInvoice.create({
      data,
    });
  }

  async approveInvoices(data: ApproveInvoicesDto) {
    return this.prismaService.integrationServiceElectronicInvoice.updateMany({
      where: {
        id: { in: data.ids },
      },
      data: {
        verifiedStatus: 'VERIFIED',
      },
    });
  }

  async sendInvoicesToMisa(data: SendInvoicesToMisaDto, user: GetUserDto, isFailed = false) {
    return this.prismaService.integrationServiceElectronicInvoice.updateMany({
      where: {
        id: { in: data.ids },
      },
      data: {
        publishStatus: isFailed ? 2 : 1,
        sentAt: new Date(),
        sentById: user.id,
        sentByName: user.name,
      },
    });
  }

  async getInvoiceByIds(ids: number[]) {
    return this.prismaService.integrationServiceElectronicInvoice.findMany({
      where: {
        id: { in: ids },
      },
    });
  }

  async getInvoiceAndDetailsByIds(ids: number[]) {
    return this.prismaService.integrationServiceElectronicInvoice.findMany({
      where: { id: { in: ids } },
      include: {
        details: {
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    });
  }

  async createErrorLog(platformId: number, invoices: IntegrationServiceElectronicInvoice, invoiceData: any, error: any, errorMessage: string[]) {
    return this.prismaService.integrationServiceElectronicInvoiceErrorLog.create({
      data: {
        platformId,
        invoiceId: invoices.id,
        requestData: invoiceData,
        responseData: error,
        errorMessage,
      },
    });
  }

  async export(platformId: number, filter: FilterElectronicInvoicesDto, limit: number, offset: number) {
    return this.queryFilter(platformId, filter)
      .selectAll('invoices')
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('integrationServiceElectronicInvoiceItems as items')
            .selectAll('items')
            .where('items.isActive', '=', true)
            .whereRef('items.invoiceId', '=', 'invoices.id'),
        ).$notNull().as('items'),
      ])
      .orderBy('invoices.createdAt', 'desc')
      .orderBy('invoices.id', 'desc')
      .offset(offset)
      .limit(limit)
      .execute();
  }

  async update(platformId: number, id: number, data: Prisma.IntegrationServiceElectronicInvoiceUpdateInput) {
    return this.prismaService.integrationServiceElectronicInvoice.update({
      where: {
        platformId,
        id,
      },
      data,
    });
  }

  async findByOrderCode(platformId: number, orderCode: string) {
    return this.prismaService.integrationServiceElectronicInvoice.findFirst({
      where: {
        platformId,
        orderCode,
      },
    });
  }

  async deleteById(platformId: number, id: number) {
    return this.prismaService.integrationServiceElectronicInvoice.update({
      where: {
        platformId,
        id,
      },
      data: {
        isActive: false,
      },
    });
  }
}
