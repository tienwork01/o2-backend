import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { Injectable } from '@nestjs/common';
import {
  CommissionUnit,
  OrderStatus,
  OrderType,
  ReportCommissionConsultantType,
} from '@prisma/client';
import { FilterReportServiceCommissionRevenueConsultantParams } from '../dto/filter-report-commission-revenue-consultant';
import { recipeCommissionReceivedAmount } from '../reports.recipe';
import { ReportJobRepository } from './report-job.repository';

@Injectable()
export class ReportJobService {
  constructor(
    private readonly reportJobRepository: ReportJobRepository,
    private readonly prismaService: PrismaReportService,
  ) { }

  async reportCommissionOrderSellingConsultant(
    platformId: number,
    filter: Omit<FilterReportServiceCommissionRevenueConsultantParams, 'orderCodes'>,
    limit: number,
    offset: number,
  ) {
    const orderPayments = await this.prismaService.orderServicePayment.findMany({
      where: {
        platformId,
        ...(!!filter?.from && !!filter?.to && {
          createdAt: {
            gte: filter.from,
            lt: filter.to,
          },
        }),
        order: {
          ...(!!filter?.orderCode && {
            code: filter.orderCode,
          }),
          ...(!!filter.visitId && {
            visitId: filter.visitId,
          }),
          orderType: OrderType.SO,
          status: { in: [OrderStatus.EXPORTED, OrderStatus.PAID] },
          isActive: true,
        },
      },
      select: {
        createdAt: true,
        order: {
          select: {
            id: true,
            orderType: true,
            code: true,
            referenceCode: true,
            customerId: true,
            customerName: true,
            cashierId: true,
            cashierName: true,
            creatorId: true,
            creatorName: true,
            orderServiceItems: {
              select: {
                productId: true,
                productName: true,
                quantity: true,
                sellingPrice: true,
                discountRate: true,
                discountAmount: true,
                consultorId: true,
                consultorName: true,
                priceAfterDiscount: true,
              },
              where: {
                isActive: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      distinct: ['orderId'],
      skip: offset,
      take: limit,
    });

    const hasMore = true;
    if (orderPayments.length === 0) {
      return {
        result: [],
        hasMore: false,
      };
    }

    // get only productId from order
    const productIds = orderPayments
      .flatMap((payment) => payment.order.orderServiceItems.map((item) => item.productId))
      .reduce((uniqueIds, productId) => {
        if (!uniqueIds.includes(productId)) {
          uniqueIds.push(productId);
        }
        return uniqueIds;
      }, []);
    // get all products
    const products = await this.reportJobRepository.getProducts(platformId, productIds);
    // get all unit
    const units = await this.prismaService.reportServiceVipServiceUnit.findMany({});
    // get user relation
    const staffIds: number[] = Array.from(new Set(
      orderPayments.reduce((ids, { order }) => {
        if (order.cashierId && !ids.includes(order.cashierId)) ids.push(order.cashierId);
        if (order.creatorId && !ids.includes(order.creatorId)) ids.push(order.creatorId);
        order.orderServiceItems.forEach((item) => {
          if (item.consultorId && !ids.includes(item.consultorId)) ids.push(item.consultorId);
        });
        return ids;
      }, [] as number[]),
    ));
    const staffs = await this.reportJobRepository.getStaffByIds(platformId, staffIds, ['title']);
    // get all product prescription
    const prescriptionCodes = orderPayments
      .map((payment) => payment.order.referenceCode)
      .filter((code) => code && code.trim() !== '');
    const prescriptions = await this.prismaService.clinicServicePrescription.findMany({
      where: {
        code: { in: prescriptionCodes },
      },
      select: {
        code: true,
        items: {
          where: {
            isActive: true,
          },
        },
      },
    });

    const result = orderPayments.flatMap((orderPayment) => {
      const { order } = orderPayment;
      if (!order || !order.orderServiceItems) return [];

      return order.orderServiceItems.flatMap((orderItem) => {
        const consultorId = orderItem.consultorId || order.cashierId || order.creatorId;
        const consultorName = orderItem.consultorName || order.cashierName || order.creatorName;
        // get product commission by productId and titleId consultant
        const consultor = staffs.find((staff) => staff.id === consultorId);
        const consultorCategory = consultor?.userCategories?.find(
          (category) => category?.category?.categoryType === 'title',
        );
        const consultorTitleId = consultorCategory?.category?.id;
        const isPharmacist =
          (consultorCategory?.category?.metadata as { isPharmacist?: boolean })?.isPharmacist || false;

        const product = products.find((item) => item.id === orderItem.productId);
        if (!product) return null;

        const typeReport =
          orderItem.consultorId && !isPharmacist
            ? ReportCommissionConsultantType.SALE
            : ReportCommissionConsultantType.NURSE;

        const prescription = prescriptions.find((item) => item.code === order.referenceCode);
        const productPrescription = prescription?.items?.find(
          (item) => item.productId === orderItem.productId,
        );
        const isAdditionalProduct = !prescription || (productPrescription?.isAdditionalItemFromOrder === null ? false : productPrescription?.isAdditionalItemFromOrder);

        if (
          typeReport === ReportCommissionConsultantType.SALE &&
          !isAdditionalProduct &&
          prescription
        ) {
          return null; // Không tính hoa hồng nếu là SALE, không phải sản phẩm bổ sung, và có đơn thuốc.
        }

        const productCommission = product.commissions?.find((item) => (
          consultorTitleId &&
          item.titleId === consultorTitleId &&
          item.start <= orderPayment.createdAt &&
          (!item.end || item.end > orderPayment.createdAt)
        ));

        // const isCommission = product.commissionUnit === CommissionUnit.CONVERSION_BY_DISCOUNTED_PRICE; // Bug
        const { priceAfterDiscount } = orderItem;

        const unitCommission = units.find((record) => {
          const minPriceValid =
            record.minPriceAfterDiscount === null || priceAfterDiscount >= record.minPriceAfterDiscount;
          const maxPriceValid =
            record.maxPriceAfterDiscount === null || priceAfterDiscount < record.maxPriceAfterDiscount;
          return minPriceValid && maxPriceValid;
        });

        const unitCommissionValue = product.commissionUnit === CommissionUnit.CONVERSION_BY_DISCOUNTED_PRICE
          ? unitCommission?.unit || 0
          : 0;

        const commissionRate = productCommission?.commissionRate || 0;
        const commissionCash = productCommission?.commissionCash || 0;
        const commissionAmount = recipeCommissionReceivedAmount(
          priceAfterDiscount,
          { commissionRate, commissionCash },
          orderItem.quantity,
        );

        return {
          platformId,
          type: typeReport,
          customerId: order.customerId,
          customerName: order.customerName,
          orderCode: order.code,
          paymentDate: orderPayment.createdAt,
          consultorId,
          consultorName,
          consultorTitleId: consultorTitleId || 20,
          productId: orderItem.productId,
          productName: orderItem.productName,
          priceAfterDiscount,
          productQuantity: orderItem.quantity,
          isCommission: Boolean(unitCommissionValue),
          unitCommission: unitCommissionValue,
          totalUnitCommission: unitCommissionValue * orderItem.quantity,
          commissionRate,
          commissionCash,
          commissionAmount,
          isAdditionalProduct,
        };
      });
    });

    return {
      result,
      hasMore,
    };
  }

  async reportCommissionOrderReturnConsultant(
    platformId: number,
    filter: Omit<FilterReportServiceCommissionRevenueConsultantParams, 'visitId'>,
    limit: number,
    offset: number,
  ) {
    const orderPayments = await this.prismaService.orderServicePayment.findMany({
      where: {
        platformId,
        ...(!!filter?.from && !!filter?.to && {
          createdAt: {
            gte: filter.from,
            lt: filter.to,
          },
        }),
        order: {
          ...(filter?.orderCode ? {
            referenceCode: filter.orderCode,
          } : {
            referenceCode: { not: '' },
          }),
          ...(!!filter?.orderCodes?.length && {
            referenceCode: {
              in: filter.orderCodes,
            },
          }),
          orderType: OrderType.SOR,
          status: { in: [OrderStatus.IMPORTED, OrderStatus.PAID] },
          isActive: true,
        },
      },
      select: {
        createdAt: true,
        order: {
          select: {
            id: true,
            orderType: true,
            code: true,
            referenceCode: true,
            customerId: true,
            customerName: true,
            cashierId: true,
            cashierName: true,
            creatorId: true,
            creatorName: true,
            orderServiceItems: {
              select: {
                productId: true,
                productName: true,
                quantity: true,
                sellingPrice: true,
                discountRate: true,
                discountAmount: true,
                consultorId: true,
                consultorName: true,
              },
              where: {
                isActive: true,
                quantity: { gt: 0 },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      distinct: ['orderId'],
      skip: offset,
      take: limit,
    });

    const hasMore = true;
    if (orderPayments.length === 0) {
      return {
        result: [],
        hasMore: false,
      };
    }

    const orderProductPairs = orderPayments.flatMap(({ order }) => order.orderServiceItems.map((item) => ({
      orderCode: order.referenceCode,
      productId: item.productId,
    })));

    const reportOrderSellings = await this.prismaService.reportServiceCommissionRevenueConsultant.findMany({
      where: {
        platformId,
        OR: orderProductPairs.map(({ orderCode, productId }) => ({
          AND: [
            { orderCode },
            { productId },
          ],
        })),
      },
    });

    const result = orderPayments.flatMap((orderPayment) => {
      const { order } = orderPayment;

      return order.orderServiceItems.map((orderItem) => {
        const reportOrderSelling = reportOrderSellings.find(
          (report) => report.orderCode === order.referenceCode && report.productId === orderItem.productId,
        );

        if (!reportOrderSelling) return null;

        delete reportOrderSelling.id;
        delete reportOrderSelling.createdAt;
        delete reportOrderSelling.updatedAt;

        return {
          ...reportOrderSelling,
          paymentDate: orderPayment.createdAt,
          orderCode: order.code,
          productQuantity: -orderItem.quantity,
          totalUnitCommission: -reportOrderSelling.unitCommission * orderItem.quantity,
          commissionAmount: recipeCommissionReceivedAmount(
            reportOrderSelling.priceAfterDiscount,
            {
              commissionRate: reportOrderSelling.commissionRate,
              commissionCash: reportOrderSelling.commissionCash,
            },
            -orderItem.quantity,
          ),
        };
      }).filter((item) => item !== null);
    });

    return {
      result,
      hasMore,
    };
  }

  async updateCommissionRevenueConsultant(platformId: number, orderCode: string) {
    // Insert order in report
    const { result: orderSelling } = await this.reportCommissionOrderSellingConsultant(platformId, {
      orderCode,
    }, 1, 0);

    const { result: orderReturn } = await this.reportCommissionOrderReturnConsultant(platformId, {
      orderCode,
    }, 1, 0);
    if (orderReturn.length || orderSelling.length) {
      // Delete order in report
      await this.reportJobRepository.updateCommissionRevenueConsultantByOrderCode(
        platformId,
        [orderCode],
        [...orderReturn, ...orderSelling],
      );
    }
  }

  async updateCommissionRevenueConsultantByVisitId(platformId: number, visitId: number) {
    const orders = await this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        visitId,
        orderType: OrderType.SO,
      },
      select: {
        code: true,
      },
    });

    if (orders.length === 0) return;

    let orderCodes = orders.map((o) => o.code);
    // Insert order in report
    const { result: orderSelling } = await this.reportCommissionOrderSellingConsultant(platformId, {
      visitId,
    }, 100, 0);

    const { result: orderReturn } = await this.reportCommissionOrderReturnConsultant(platformId, {
      orderCodes,
    }, 100, 0);

    const returnedOrders = await this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        referenceCode: {
          in: orderCodes,
        },
        orderType: OrderType.SOR,
      },
      select: {
        code: true,
      },
    });
    if (returnedOrders.length > 0) {
      orderCodes = [...orderCodes, ...returnedOrders.map((o) => o.code)];
    }

    if ((orderReturn.length || orderSelling.length) && orders.length) {
      // Delete order in report
      await this.reportJobRepository.updateCommissionRevenueConsultantByOrderCode(
        platformId,
        orderCodes,
        [...orderReturn, ...orderSelling],
      );
    }
  }

  async updateStaffOrderCommission(platformId: number, orderCode: string) {
    // Delete order in report
    await this.reportJobRepository.deleteStaffOrderCommissionByOrderCode(orderCode);

    // Insert order in report
    const commissionByOrder = await this.reportJobRepository.reportStaffCommissionByOrder(platformId, {
      orderCode,
    }, 100, 0);
    if (commissionByOrder.length) {
      await this.reportJobRepository.updateStaffOrderCommissionByOrderCode(commissionByOrder);
    }
  }

  async updateFirstOrderCommission(platformId: number, customerId: number) {
    // Delete order in report
    await this.reportJobRepository.deleteFirstOrderCommissionByCustomerId(platformId, customerId);

    // Insert order in report
    const commissionByOrder = await this.reportJobRepository.reportFirstOrderCommissionV2({
      platformId,
      customerId,
      offset: 0,
      limit: 2,
    });

    if (commissionByOrder.length) {
      const result = commissionByOrder.map((one) => ({
        platformId: 1,
        orderId: one.orderId,
        orderCode: one.orderCode,
        customerId: one.customerId,
        customerName: one.customerName,
        customerPhone: one.customerPhone,
        customerEmail: one.customerEmail,
        orderPaidAt: one.paidAt,
        orderTotalAmount: one.totalAmount,
        creatorIdOfCustomer: one.customerCreatorId,
        creatorNameOfCustomer: one.customerCreatorName,
        creatorTitleIdOfCustomer: one.customerCreatorTitleId,
        creatorTitleNameOfCustomer: one.customerCreatorTitleName,
        hasVipService: one.commissionProducts !== null,
        vipServiceTypeId: one.vipServiceTypeId,
        vipServiceTypeName: one.vipServiceTypeCode,
        vipServiceProducts: one.commissionProducts !== null ? one.commissionProducts : [],
        vipServiceCommissionAmount: one.vipServiceTypeCommissionAmount || 0,
        orderCommissionAmount: one.orderBasedCommissionAmount || 0,
        totalCommissionAmount: (one.orderBasedCommissionAmount || 0) + (one.vipServiceTypeCommissionAmount || 0),
      }));
      await this.reportJobRepository.updateFirstOrderCommissionByOrderCode(result);
    }
  }

  async updateServiceUsageReport(platformId: number, serviceUsageId: number) {
    const serviceUsage = await this.prismaService.clinicServiceServiceUsage.findUnique({
      where: {
        id: serviceUsageId,
      },
      include: {
        product: true,
      },
    });

    const result = await this.reportJobRepository.reportClinicUsagesRawDataUsingPrisma(platformId, {
      serviceUsageId,
    }, 1, 0);

    if (result.length) {
      await this.reportJobRepository.updateClinicUsageReport(
        serviceUsage.product.orderId,
        serviceUsage.product.productId,
        result,
      );
    }
  }

  async createDiagnosisAndSymptomLog(platformId: number, visitId: number, diagnosis: string[], symptom: string[]) {
    await this.reportJobRepository.createDiagnosisAndSymptomLog(platformId, visitId, diagnosis, symptom);
  }
}
