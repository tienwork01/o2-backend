import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';

import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { logger } from '@n-utils';
import { PrismaService } from '@n-database/prisma/prisma.service';
// import { OrderService } from '@n-modules/order-service/orders/services';
import { ElectronicInvoicesService } from './electronic-invoices.service';

@Injectable()
export class ElectronicInvoiceJob implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly electronicInvoicesService: ElectronicInvoicesService,
    // private readonly orderService: OrderService,
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService,
  ) { }

  private readonly misaTaxCode: string = this.configService.get('misa.misaTaxCode');

  async onModuleInit() {
    // await this.handleCron();
    // await this.updateInvoices();
    // await this.updateInvoiceItems();
    // await this.updateOrgInvNo();
  }

  @Cron('*/5 * * * *', {
    timeZone: TIMEZONE_VN,
  })
  async handleCron() {
    await this.updateInvNo();
    await this.updateOrgInvNo();
  }

  private isCanTho(invoice: any) {
    return invoice?.branchName === 'Cần Thơ';
  }

  async updateInvNo() {
    try {
      const invoices = await this.prismaService.integrationServiceElectronicInvoice.findMany({
        where: {
          publishDate: null,
          publishStatus: {
            in: [1, 2],
          },
        },
      });
      if (invoices.length === 0) return;
      const canThoInvoices = invoices.filter((inv) => this.isCanTho(inv));
      const otherInvoices = invoices.filter((inv) => !this.isCanTho(inv));

      let invoicesMisa: any[] = [];
      if (canThoInvoices.length > 0) {
        const canThoRefIds = canThoInvoices.map((i) => i.refId);
        const canThoTaxCode = `${this.misaTaxCode}-003`;
        const res = await this.electronicInvoicesService.getInvoiceMisa(canThoRefIds, canThoTaxCode);
        invoicesMisa = invoicesMisa.concat(res || []);
      }
      if (otherInvoices.length > 0) {
        const otherRefIds = otherInvoices.map((i) => i.refId);
        const res = await this.electronicInvoicesService.getInvoiceMisa(otherRefIds, this.misaTaxCode);
        invoicesMisa = invoicesMisa.concat(res || []);
      }

      await Promise.all(invoices.map(async (invoice) => {
        const invoiceMisa = invoicesMisa.find((e) => e.RefID.replaceAll('-', '') === invoice.refId);
        if (invoiceMisa && invoiceMisa.PublishingTime) {
          return this.prismaService.integrationServiceElectronicInvoice.update({
            where: { id: invoice.id },
            data: { publishDate: invoiceMisa?.PublishingTime, invNo: invoiceMisa?.InvNo, publishStatus: 3 },
          });
        }
      }));
    } catch (error) {
      this.logger.error('Error syncing electronic invoices invNo', error);
    }
  }

  async updateOrgInvNo() {
    try {
      const invoices = await this.prismaService.integrationServiceElectronicInvoice.findMany({
        where: {
          orgRefId: { not: null },
          OR: [
            { orgInvNo: null },
            { orgInvNo: '' },
          ],
        },
      });

      if (invoices.length === 0) return;
      const canThoInvoices = invoices.filter((inv) => this.isCanTho(inv));
      const otherInvoices = invoices.filter((inv) => !this.isCanTho(inv));

      let invoicesMisa: any[] = [];
      if (canThoInvoices.length > 0) {
        const canThoRefIds = canThoInvoices.map((i) => i.orgRefId);
        const canThoTaxCode = `${this.misaTaxCode}-003`;
        const res = await this.electronicInvoicesService.getInvoiceMisa(canThoRefIds, canThoTaxCode);
        invoicesMisa = invoicesMisa.concat(res || []);
      }
      if (otherInvoices.length > 0) {
        const otherRefIds = otherInvoices.map((i) => i.orgRefId);
        const res = await this.electronicInvoicesService.getInvoiceMisa(otherRefIds, this.misaTaxCode);
        invoicesMisa = invoicesMisa.concat(res || []);
      }

      await Promise.all(invoices.map(async (invoice) => {
        const invoiceMisa = invoicesMisa.find((e) => e.RefID.replaceAll('-', '') === invoice.orgRefId);
        if (invoiceMisa && invoiceMisa.PublishingTime) {
          return this.prismaService.integrationServiceElectronicInvoice.update({
            where: { id: invoice.id },
            data: { orgInvNo: invoiceMisa?.InvNo },
          });
        }
      }));
    } catch (error) {
      this.logger.error('Error syncing electronic invoices orgInvNo', error);
    }
  }
  // async updateInvoices() {
  //   const orderCodes = [
  //     // 'SO250913144935129V2',
  //     // 'SO250826074829176R0',
  //     // 'SO250826075233089R1',
  //     // 'SO250826075553952R2',
  //     // 'SO250826080325838R5',
  //     // 'SO250826080743513R6',
  //     // 'SO250826080743513R6',
  //     // 'SO250826082235560R9',
  //     // 'SO250828031051356RP',
  //     // 'SO250826085510321RA',
  //     // 'SO250826090556250RB',
  //     // 'SO250828084205607S8',
  //     // 'SO250914120818135VH',
  //     // 'SO250828085633349S9',
  //     // 'SO250828090445269SD',
  //     // 'SO250828090907488SF',
  //     // 'SO250912104112043US',
  //     // 'SO250912104521419UT',
  //     // 'SO250912111431085UV',
  //     // 'SO250914095240236VA',
  //     // 'SO250913193955282V4',
  //     // 'SO250913192306122V3',
  //     // 'SO250913195329030V6',
  //     // 'SO250913195642818V7',
  //     // 'SO250913200445256V8',
  //     // 'SO250913055046482UZ',
  //     // 'SO250914122720936VK',
  //     // 'SO250914101211777VB',
  //     // 'SO250914102548325VC',
  //     // 'SOR250828110248458SH',
  //     // 'SOR250828112307346SJ',
  //     // 'SOR250828113620000SL',

  //     // 'SOR250828110942482SI',
  //     // 'SOR250828113014444SK',
  //     // 'SOR250828114132556SN',
  //     // 'SOR250828114539775SO',
  //     // 'SOR250829032827291SQ',
  //     // 'SOR250914114633208VE',
  //     // 'SOR250914114202590VD',
  //     // 'SOR250914115526167VF',
  //     // 'SOR250914120909173VI',
  //     // 'SOR250914122203811VJ',
  //     // 'SOR250914122822828VL',
  //     'SO250915035620559VN',
  //   ];

  //   const orderIds = await this.prismaService.orderServiceOrder.findMany({
  //     where: {
  //       code: {
  //         in: orderCodes,
  //       },
  //     },
  //     select: {
  //       id: true,
  //     },
  //   });

  //   const invoices = await this.prismaService.integrationServiceElectronicInvoice.findMany({
  //     where: {
  //       orderId: {
  //         in: orderIds.map((order) => order.id),
  //       },
  //     },
  //     select: {
  //       id: true,
  //     },
  //   });

  //   await this.prismaService.integrationServiceElectronicInvoiceItem.deleteMany({
  //     where: {
  //       invoiceId: {
  //         in: invoices.map((invoice) => invoice.id),
  //       },
  //     },
  //   });

  //   await this.prismaService.integrationServiceElectronicInvoiceErrorLog.deleteMany({
  //     where: {
  //       invoiceId: {
  //         in: invoices.map((invoice) => invoice.id),
  //       },
  //     },
  //   });

  //   await this.prismaService.integrationServiceElectronicInvoice.deleteMany({
  //     where: {
  //       id: {
  //         in: invoices.map((invoice) => invoice.id),
  //       },
  //     },
  //   });

  //   // eslint-disable-next-line no-restricted-syntax
  //   for (const orderId of orderIds) {
  //     await this.orderService.prepareElectronicInvoice(1, orderId.id);
  //   }
  // }

  // async updateInvoiceItems() {
  //   const invoiceItems = await this.prismaService.integrationServiceElectronicInvoiceItem.findMany({

  //   });

  //   // eslint-disable-next-line no-restricted-syntax
  //   for (const invoiceItem of invoiceItems) {
  //     await this.prismaService.integrationServiceElectronicInvoiceItem.update({
  //       where: { id: invoiceItem.id },
  //       data: { vatName: `Thuế ${invoiceItem.vatRate * 100}%` },
  //     });
  //   }
  // }
}
