import { Injectable, OnModuleInit } from '@nestjs/common';
import * as cron from 'node-cron';
import {
  CategoryType, FormType, OrderType, Prisma, ProductGroup, UserType,
} from '@prisma/client';
import moment from 'moment-timezone';

import { formatDate, logger } from '@n-utils';
import { PrismaService } from '@n-database/prisma/prisma.service';

@Injectable()
export class SyncReport implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(private readonly prismaService: PrismaService) { }

  // 0 * * * *: Every 00h and 12h
  async onModuleInit() {
    cron.schedule('0 0 * * *', async () => {
      await this.reportRevenueByOrder();
      await this.reportOutpatient();
      await this.reportMedicalExaminationBook();
      await this.reportMedicine();
    });
  }

  private async reportRevenueByOrder() {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    try {
      await this.prismaService.reportServiceRevenueByOrder.deleteMany({});

      while (hasMore) {
        const orders = await this.prismaService.orderServiceOrder.findMany({
          include: {
            branch: {
              select: {
                name: true,
              },
            },
            warehouse: {
              select: {
                name: true,
              },
            },
            orderServiceItems: {
              include: {
                unitMeasurement: {
                  select: {
                    name: true,
                  },
                },
                barcode: {
                  select: {
                    barcodeId: true,
                  },
                },
              },
            },
            orderServicePayments: {
              include: {
                paymentMethod: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
          orderBy: { id: 'desc' },
          skip: page * limit,
          take: limit,
        });

        page += 1;

        if (orders.length < limit) { hasMore = false; }

        const prescriptions = await this.prismaService.clinicServicePrescription.findMany({
          where: {
            code: { in: orders.map((order) => order.referenceCode).filter((one) => one) },
          },
          select: {
            visitId: true,
            code: true,
          },
        });

        const visits = await this.prismaService.clinicServiceVisit.findMany({
          where: {
            id: { in: prescriptions.map((prescription) => prescription.visitId) },
          },
        });

        const titles = await this.prismaService.authServiceUsersOnCategories.findMany({
          where: {
            userId: {
              in: orders.map((order) => order.creatorId),
            },
            category: {
              categoryType: CategoryType.title,
            },
          },
          include: {
            category: true,
          },
        });

        const customers = await this.prismaService.customerServiceCustomer.findMany({
          where: {
            id: {
              in: orders.map((order) => order.customerId),
            },
          },
        });

        const barcodes = await this.prismaService.warehouseServiceBarcode.findMany({
          where: {
            id: {
              in: orders.flatMap((order) => order.orderServiceItems.flatMap((item) => item.barcode.map((one) => one.barcodeId))),
            },
          },
        });

        const data: Prisma.ReportServiceRevenueByOrderUncheckedCreateInput[] = orders.map((order) => {
          const prescription = prescriptions.find((one) => one.code === order.referenceCode);

          return {
            platformId: 1,
            code: order.code,
            orderType: order.orderType,
            createdAt: order.createdAt,
            customerId: order.customerId,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            customerAddress: customers.find((customer) => customer.id === order.customerId)?.address,
            customerCheckupCount: visits.find((visit) => visit.id === prescription?.visitId)?.checkupCount,

            branchName: order.branch?.name,
            warehouseName: order.warehouse?.name,

            totalAmount: order.totalAmount,

            productName: order.orderServiceItems.map((item) =>
              item.productName),

            productTypeName: order.orderServiceItems.map((item) =>
              item.productTypeName),

            sku: order.orderServiceItems.map((item) =>
              item.sku),

            unitMeasurement: order.orderServiceItems.map((item) =>
              item.unitMeasurement?.name),

            quantity: order.orderServiceItems.map((item) =>
              item.quantity),
            barcode: order.orderServiceItems.map((item) =>
              item.barcode.map((itemBarcode) => barcodes.find((one) => one.id === itemBarcode.barcodeId)?.barcode)?.join(', ')),
            lotNumber: order.orderServiceItems.map((item) =>
              item.barcode.map((itemBarcode) => barcodes.find((one) => one.id === itemBarcode.barcodeId)?.lotNumber)?.join(', ')),
            expDate: order.orderServiceItems.map((item) =>
              item.barcode.map((itemBarcode) => formatDate(barcodes.find((one) => one.id === itemBarcode.barcodeId)?.expDate ?? null))?.join(', ')),
            sellingPrice: order.orderServiceItems.map((item) =>
              item.sellingPrice),
            totalDiscount: order.orderServiceItems.map((item) =>
              item.discountRate * item.sellingPrice + item.discountAmount),
            finalSellingPrice: order.orderServiceItems.map((item) =>
              item.sellingPrice - (item.discountRate * item.sellingPrice + item.discountAmount)),
            itemTotalPrice: order.orderServiceItems.map((item) =>
              (item.sellingPrice - (item.discountRate * item.sellingPrice + item.discountAmount)) * item.quantity),
            creatorName: order.creatorName,

            creatorTitles: titles.filter((one) => one.userId === order.creatorId)?.map((title) => title.category?.name)?.join(', '),
          };
        });

        await this.prismaService.reportServiceRevenueByOrder.createMany({
          data,
        });
      }

      this.logger.info('Report Revenue by order successfully!');
    } catch (error) {
      this.logger.error('Report Revenue by order error:', error);
    }
  }

  private async reportOutpatient() {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    try {
      await this.prismaService.reportServiceOutpatient.deleteMany({});

      while (hasMore) {
        const visits = await this.prismaService.clinicServiceVisit.findMany({
          select: {
            id: true,
            customerId: true,
            customerName: true,
          },
          orderBy: {
            id: 'desc',
          },
          skip: page * limit,
          take: limit,
        });

        page += 1;

        if (visits.length < limit) { hasMore = false; }

        const fieldResponses = await this.prismaService.formServiceFieldResponse.findMany({
          where: {
            response: {
              referenceCode: {
                in: visits.map((visit) => visit.id.toString()),
              },
              userType: UserType.STAFF,
            },
            field: {
              OR: [
                { label: { contains: 'tình trạng mụn', mode: 'insensitive' } },
                { label: { contains: 'chẩn đoán', mode: 'insensitive' } },
              ],
            },
            metadata: { not: null },
          },
          select: {
            fieldId: true,
            field: {
              select: {
                label: true,
              },
            },
            response: {
              select: {
                referenceCode: true,
                createdByName: true,
              },
            },
            metadata: true,
          },
        });

        const data: Prisma.ReportServiceOutpatientUncheckedCreateInput[] = visits.map((visit) => ({
          platformId: 1,
          customerName: visit?.customerName,
          customerCode: visit?.customerId?.toString(),
          reason: (fieldResponses
            .find((one) => one.response.referenceCode === visit.id.toString() && one.field.label.toLowerCase().includes('tình trạng mụn'))?.metadata as { value: string[] })?.value?.join(', '),
          diagnosis: (fieldResponses
            .find((one) => one.response.referenceCode === visit.id.toString() && one.field.label.toLowerCase().includes('chẩn đoán'))?.metadata as any)?.value,
          doctorName: fieldResponses
            .find((one) => one.response.referenceCode === visit.id.toString() && one.field.label.toLowerCase().includes('chẩn đoán'))?.response?.createdByName,
        })).filter((one) => !!one.doctorName);

        await this.prismaService.reportServiceOutpatient.createMany({
          data,
        });
      }

      this.logger.info('Report outpatient successfully!');
    } catch (error) {
      this.logger.error('Report outpatient error:', error);
    }
  }

  private async reportMedicalExaminationBook() {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    try {
      await this.prismaService.reportServiceMedicalExaminationBook.deleteMany({});

      while (hasMore) {
        // 1. Get basic information about the visit
        const baseVisits = await this.prismaService.clinicServiceVisit.findMany({
          where: {
            ClinicServicePrescription: {
              some: {},
            },
          },
          select: {
            id: true,
            createdAt: true,
            index: true,
            customerId: true,
          },
          orderBy: {
            id: 'desc',
          },
          skip: page * limit,
          take: limit,
        });

        page += 1;

        // if (baseVisits.length < limit)
        hasMore = false;

        // 2. Get customer information
        const customerIds = baseVisits.map((visit) => visit.customerId);
        const customers = await this.prismaService.customerServiceCustomer.findMany({
          where: {
            id: {
              in: customerIds,
            },
          },
          select: {
            id: true,
            name: true,
            healthId: true,
            ethnicity: true,
            occupation: true,
            province: true,
            district: true,
            ward: true,
            address: true,
            sex: true,
            birth: true,
          },
        });

        // 3. Get examination results
        const fieldResponses = await this.prismaService.formServiceFieldResponse.findMany({
          where: {
            response: {
              referenceCode: {
                in: baseVisits.map((visit) => visit.id.toString()),
              },
              userType: UserType.STAFF,
              form: {
                type: FormType.MEDICAL_RECORD,
              },
            },
            field: {
              OR: [
                { label: { contains: 'triệu chứng', mode: 'insensitive' } },
                { label: { contains: 'chẩn đoán', mode: 'insensitive' } },
              ],
            },
            metadata: { not: null },
          },
          select: {
            fieldId: true,
            field: {
              select: {
                label: true,
              },
            },
            response: {
              select: {
                referenceCode: true,
                createdByName: true,
              },
            },
            metadata: true,
          },
        });

        // console.log(fieldResponses)
        // 4. Get prescription information
        const prescriptionItemsRes = await this.prismaService.clinicServicePrescriptionItem.findMany({
          where: {
            prescription: {
              visitId: {
                in: baseVisits.map((visit) => visit.id),
              },
            },
          },
          include: {
            prescription: {
              select: {
                visitId: true,
              },
            },
          },
        });

        // 5. Combine data
        const result = baseVisits.map((visit) => {
          const customer = customers.find((c) => c.id === visit.customerId);
          return {
            createdAt: visit.createdAt,
            index: visit.index,
            visitId: visit.id,
            customerName: customer?.name,
            healthId: customer?.healthId,
            ethnicity: customer?.ethnicity,
            occupation: customer?.occupation,
            province: customer?.province,
            district: customer?.district,
            ward: customer?.ward,
            address: customer?.address,
            sex: customer?.sex,
            birth: customer?.birth,
            checkupResults: fieldResponses
              .filter((cr) => cr.response.referenceCode === visit.id.toString())
              .map((cr) => ({
                fieldId: cr.fieldId,
                fieldLabel: cr.field.label,
                createdByName: cr.response.createdByName,
                responseMetadata: cr.metadata,
              })),
            prescriptionItems: prescriptionItemsRes
              .filter((pi) => pi.prescription.visitId === visit.id)
              .map(({ prescription, ...item }) => item),
          };
        });

        const data = result.filter((one) => one.checkupResults.length)?.map((one) => {
          const addressArray = [one.address, one.ward, one.district, one.province];
          const address = addressArray.filter((item) => item !== null && item !== undefined && item !== '').join(', ');
          const checkupResults = one.checkupResults || [];
          const prescriptionItems = one.prescriptionItems || [];

          return {
            platformId: 1,
            createdAt: one.createdAt,
            index: one.index,
            customerName: one.customerName,
            male: one.sex === 'Nam' && one.birth ? moment().diff(moment(one.birth), 'years') : null,
            female: one.sex === 'Nữ' && one.birth ? moment().diff(moment(one.birth), 'years') : null,
            healthId: one.healthId,
            address,
            occupation: one.occupation,
            ethnicity: one.ethnicity,
            symptom: checkupResults
              .filter((item: any) =>
                item.fieldLabel.toLowerCase().includes('triệu chứng') && item.responseMetadata?.value)
              .map((item: any) => item.responseMetadata?.value)?.[0],
            diagnosis: checkupResults
              .filter((item: any) =>
                item.fieldLabel.toLowerCase().includes('chẩn đoán') && item.responseMetadata?.value)
              .map((item: any) => item.responseMetadata?.value)?.[0],
            prescriptionItems: prescriptionItems.map((item) => ([item.productName, item.quantity?.toString(), item.uomName])),
            doctorName: checkupResults?.[0]?.createdByName,
          };
        });

        await this.prismaService.reportServiceMedicalExaminationBook.createMany({
          data,
        });
      }

      this.logger.info('Report medical examination book successfully!');
    } catch (error) {
      this.logger.error('Report medical examination book error:', error);
    }
  }

  private async reportMedicine() {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    try {
      await this.prismaService.reportServiceMedicine.deleteMany({});

      while (hasMore) {
        const orderItems = await this.prismaService.orderServiceItem.findMany({
          where: {
            order: {
              orderType: OrderType.SO,
            },
            productGroup: ProductGroup.MEDICINE,
          },
          select: {
            productId: true,
            createdAt: true,
            productName: true,
            unitMeasurement: {
              select: {
                name: true,
              },
            },
            quantity: true,
            order: {
              select: {
                branchId: true,
                customerName: true,
                customerId: true,
              },
            },
          },
          orderBy: {
            id: 'desc',
          },
          skip: page * limit,
          take: limit,
        });

        const productIds = orderItems.map((item) => item.productId);

        const products = await this.prismaService.productServiceProduct.findMany({
          where: {
            id: { in: productIds },
          },
          select: {
            description: true,
            id: true,
          },
        });

        const descriptionMap = new Map(products.map((product) => [product.id, product.description]));

        page += 1;

        if (orderItems.length < limit) { hasMore = false; }

        const customers = await this.prismaService.customerServiceCustomer.findMany({
          where: {
            id: { in: orderItems.map((one) => one.order.customerId) },
          },
          select: {
            id: true,
            address: true,
            ward: true,
            province: true,
            district: true,
          },
        });

        const data: Prisma.ReportServiceMedicineUncheckedCreateInput[] = orderItems.map((item) => {
          const customer = customers.find((c) => c.id === item.order.customerId);
          return {
            platformId: 1,
            createdAt: item.createdAt,
            productName: item.productName,
            description: descriptionMap.get(item.productId),
            quantity: item.quantity,
            uomName: item.unitMeasurement.name,
            customerName: item.order.customerName,
            customerAddress: [
              customer?.address,
              customer?.ward,
              customer?.district,
              customer?.province,
            ].filter(Boolean).join(', '),
            branchId: item.order.branchId,
          };
        });

        await this.prismaService.reportServiceMedicine.createMany({
          data,
        });
      }

      this.logger.info('Report medicine successfully!');
    } catch (error) {
      this.logger.error('Report medicine error:', error);
    }
  }
}
