/* eslint-disable no-continue */
/* eslint-disable no-restricted-syntax */
import { REPORT_TYPES, TITLES, VIP_SERVICE_TYPES } from '@n-constants';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';

import { FilterClinicParams } from '@n-modules/report-service/dto/filter-report-clinic.dto';
import {
  FilterStaffCommissionByOrderParams,
} from '@n-modules/report-service/dto/filter-report-staff-commission-by-order.dto';
import { ReportRepositoryHelper } from '@n-modules/report-service/jobs/reports.repository.helper';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import {
  CategoryType,
  OrderStatus,
  OrderType,
  Prisma,
  ServiceUsage,
  VisitMovementStatus,
} from '@prisma/client';
import moment from 'moment-timezone';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { jsonBuildObject } from 'kysely/helpers/postgres';
import {
  getStaffCommissionValid, recipeCommissionOriginal, recipeCommissionRate, recipeCommissionReceived, UserHaveCommissions,
} from '../reports.recipe';
import type { FilterReportFirstOrderCommissionsParams } from '../dto/filter-first-order-commissions.dto';

type FindUsedVIPServiceCustomersParams = {
  platformId: number;
  start: Date;
  end: Date;
  limit: number;
  offset: number;
};

type ServedStaff = {
  servedStaffId: number;
  servedStaffName: string;
  title: string;
  titleId: number;
  movements: {
    start: Date;
    end: Date;
    createdAt: Date;
    updatedAt: Date;
    status: VisitMovementStatus;
    visit: {
      id: number;
      customerId: number;
    };
    servedStaffId: number;
    servedStaffName: string;
    queue: {
      branch: {
        id: number;
        name: string;
      };
    };
    servedStaffTitle: {
      name: string;
    };
  }[];
};

interface GroupedResultItem {
  platformId: number;
  serviceName: string;
  serviceUsedQuantity: number;
  customerId: number;
  customerName: string;
  nearestDate: Date;
  paymentDate: Date | null;
  appointmentDate: string;
  servedStaffName: string;
  usedAt?: Date | null;
}

@Injectable()
export class ReportJobRepository {
  constructor(
    private readonly prismaWrite: PrismaService,
    private readonly prismaService: PrismaReportService,
    private readonly reportRepositoryHelper: ReportRepositoryHelper,
  ) {
  }

  async getCategories(
    platformId: number,
    { type, ids }: { type?: CategoryType, ids?: number[] },
  ) {
    return this.prismaService.reportServiceCategory.findMany({
      where: {
        ...(type && { categoryType: type }),
        ...(ids?.length && { id: { in: ids } }),
        platformId,
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  async getCategoryById(
    platformId: number,
    id: number,
  ) {
    return this.prismaService.cateServiceCategory.findFirst({
      where: {
        id,
        platformId,
      },
    });
  }

  async getAutoCompleteOptionById(
    platformId: number,
    id: number,
  ) {
    return this.prismaService.customerServiceAutocompleteOption.findFirst({
      where: {
        id,
        platformId,
      },
    });
  }

  async reportServedStaffUsingPrismaByDay({
    platformId, start, end,
  }: { platformId: number; start: Date; end: Date }): Promise<Prisma.ReportServiceServedStaffCreateManyInput[]> {
    const visitMovements = await this.prismaService.clinicServiceVisitMovement.findMany({
      select: {
        servedStaffId: true,
        servedStaffName: true,
        createdAt: true,
        updatedAt: true,
        visit: {
          select: {
            id: true,
            customerId: true,
          },
        },
        start: true,
        end: true,
        status: true,
        queue: {
          select: {
            branch: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        servedStaffTitleId: true,
        servedStaffTitle: {
          select: {
            name: true,
            id: true,
          },
        },
      },
      where: {
        platformId,
        createdAt: {
          gte: start,
          lte: end,
        },
        servedStaffId: {
          not: null,
        },
        visit: {
          isActive: true,
        },
        ...allRecordsCondition,
      },
    });

    // Group by staff
    const staffs = visitMovements.reduce((acc: ServedStaff[], movement) => {
      const staff = acc.find((item) => item.servedStaffId === movement.servedStaffId);
      if (staff) {
        staff.movements.push(movement);
      } else {
        acc.push({
          servedStaffId: movement.servedStaffId,
          servedStaffName: movement.servedStaffName,
          title: movement.servedStaffTitle?.name,
          titleId: movement.servedStaffTitle?.id,
          movements: [movement],
        });
      }
      return acc;
    }, [] as ServedStaff[]);

    const result = [];

    for (const staff of staffs) {
      const customerIds = staff.movements.reduce((acc: number[], movement) => {
        const { customerId } = movement.visit;
        if (acc.findIndex((id) => id === customerId) === -1) {
          acc.push(customerId);
        }
        return acc;
      }, [] as number[]);

      const successCustomerIds = Array.from(
        new Set(
          staff.movements
            .filter(movement => movement.status === VisitMovementStatus.SERVED)
            .map(movement => movement.visit.customerId)
        )
      );

      // Total customer
      const countCustomer = customerIds.length;

      const countCustomerSuccess = successCustomerIds.length;

      // Get order of customer
      const orderOfCustomer = await this.prismaService.orderServiceOrder.findMany({
        where: {
          customerId: {
            in: customerIds,
          },
          createdAt: {
            lt: start,
          },
        },
      });

      // New customer is customer who has no order before start date
      const newCustomerIds = customerIds.filter((id) => !orderOfCustomer.find((order) => order.customerId === id));

      // Old customer is customer who has order before start date
      const oldCustomerIds = customerIds.filter((id) => !newCustomerIds.includes(id));
      const countOldCustomer = countCustomer - newCustomerIds.length;

      // Average time to serve new customer
      const newCustomerMovements = staff.movements.filter((movement) => newCustomerIds.includes(movement.visit.customerId));
      const newCustomerTime = newCustomerMovements.reduce((acc, movement) => {
        if (!movement.end || !movement.start) {
          return acc;
        }
        return acc + movement.end.getTime() - movement.start.getTime();
      }, 0);
      const newCustomerAverageTime = newCustomerMovements.length ? newCustomerTime / newCustomerMovements.length : 0;

      // Average time to serve old customer
      const oldCustomerMovements = staff.movements.filter((movement) => oldCustomerIds.includes(movement.visit.customerId));
      const oldCustomerTime = oldCustomerMovements.reduce((acc, movement) => {
        if (!movement.start || !movement.end) {
          return acc;
        }
        return acc + movement.end.getTime() - movement.start.getTime();
      }, 0);

      const oldCustomerAverageTime = oldCustomerMovements.length ? oldCustomerTime / oldCustomerMovements.length : 0;

      result.push({
        platformId,
        servedStaffId: staff.servedStaffId,
        servedStaffName: staff.servedStaffName,
        title: staff.title,
        titleId: staff.titleId,
        branchName: staff.movements[0].queue.branch.name,
        branchId: staff.movements[0].queue.branch.id,
        countCustomer,
        countCustomerSuccess,
        countNewCustomer: newCustomerIds.length,
        countOldCustomer,
        newCustomerAverageTime: newCustomerAverageTime?.toString(),
        oldCustomerAverageTime: oldCustomerAverageTime?.toString(),
        createdAt: start,
      });
    }

    return result;
  }

  async reportCustomerByStaffAssignments({
    platformId, start, end,
  }: { platformId: number; start: Date; end: Date }): Promise<Prisma.ReportServiceCustomerByStaffAssignmentsCreateManyInput[]> {
    // const maxDays = 1;

    // if (moment(end).diff(moment(start), 'days') > maxDays) {
    //   throw new Error('Date range must be less than 1 day');
    // }

    const lastMovements = this.prismaService.kysely
      .selectFrom('clinicServiceVisitMovements as cm')
      .select(['visitId', 'queueId'])
      .where(
        (qb) =>
          qb
            .selectFrom('clinicServiceVisitMovements as cm2')
            .select(sql`COUNT(*)`.as('count'))
            .whereRef('cm2.visitId', '=', 'cm.visitId')
            .whereRef('cm2.createdAt', '>', 'cm.createdAt'),
        '=',
        0,
      )
      .as('lastMovements');

    const staffs = await this.prismaService.kysely
      .selectFrom('clinicServiceVisits as csv')
      .innerJoin(lastMovements, 'csv.id', 'lastMovements.visitId')
      .innerJoin('clinicServiceQueues as csq', 'lastMovements.queueId', 'csq.id')
      .innerJoin('customerServiceStaffAssignments as sc', 'csv.customerId', 'sc.customerId')
      .where('csv.isActive', '=', true)
      .where('sc.isActive', '=', true)
      .where('csv.createdAt', '>=', start)
      .where('csv.createdAt', '<', end)
      .where(
        (eb) => eb.exists(
          eb.selectFrom('orderServiceOrders as oso')
            .whereRef('oso.visitId', '=', 'csv.id')
            .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', ['PAID', 'EXPORTED']),
        ),
      )
      .groupBy(['sc.staffName', 'sc.staffId', 'sc.staffTitleId', 'csq.branchId'])
      .select([
        'sc.staffName',
        'sc.staffId',
        'sc.staffTitleId',
        'csq.branchId',
        sql`COUNT(DISTINCT CONCAT(csv.customer_id, '-', DATE(csv.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')))`.as('visitCount'),
      ])
      .orderBy('visitCount', 'desc')
      .execute();

    // Get list branch
    const branches = await this.prismaService.cateServiceCategory.findMany({
      select: {
        id: true,
        name: true,
      },
      where: {
        platformId,
        categoryType: CategoryType.branch,
      },
    });

    const branchesMap = new Map(branches.map((branch) => [branch.id, branch.name]));

    const result = staffs.map((staff) => {
      const branchName = branchesMap.get(staff.branchId);
      return {
        platformId,
        staffId: staff.staffId,
        staffName: staff.staffName,
        staffTitleId: staff.staffTitleId,
        branchId: staff.branchId,
        branchName,
        countOrder: Number(staff.visitCount),
        createdAt: start,
      };
    });

    return result;
  }

  async getStaffByIds(platformId: number, ids: number[], categoryTypes?: CategoryType[]) {
    return this.prismaService.authServiceUser.findMany({
      where: {
        platformId,
        id: { in: ids },
      },
      select: {
        id: true,
        userCategories: {
          where: {
            ...(categoryTypes && {
              category: {
                categoryType: { in: categoryTypes },
              },
            }),
          },
          select: {
            category: true,
          },
        },
      },
    });
  }

  async reportUsedVIPServiceCustomersUsingPrisma({
    platformId, start, end, limit, offset,
  }: FindUsedVIPServiceCustomersParams) {
    // Get list serviceUsages
    const result = await this.prismaService.kysely
      .selectFrom('clinicServiceServiceUsages as su')
      .innerJoin('clinicServiceVisits as v', 'v.id', 'su.visitId')
      .innerJoin('clinicServiceServiceWallets as w', 'w.id', 'su.productId')
      .innerJoin('reportServiceVipServices as vs', 'vs.productId', 'w.productId')
      .leftJoin('orderServicePayments as p', 'p.orderId', 'w.orderId')
      .leftJoin('scheduleServiceAppointments as a', (join) => join.onRef(sql`CAST(v.reference_code AS INTEGER)`, '=', 'a.id'))
      .select([
        'su.platformId',
        'w.productName as serviceName',
        'su.quantity as serviceUsedQuantity',
        'v.customerId',
        'v.customerName',
        'v.createdAt as nearestDate',
        'p.createdAt as paymentDate',
        'a.date as appointmentDate',
        'su.createdByName as servedStaffName',
        'su.createdById as servedStaffId',
        'su.createdAt as usedAt',
      ])
      .distinct()
      .where('su.isActive', '=', true)
      .where('v.isActive', '=', true)
      .where('su.platformId', '=', platformId)
      .where('w.isDeleted', '=', false)
      .where('vs.isActive', '=', true)
      .$if(!!start && !!end, (qb) =>
        qb.where('p.createdAt', '>=', start).where('p.createdAt', '<', end))
      .offset(offset)
      .limit(limit)
      .execute();

    // Post-process result
    const groupedResult = result.reduce<Record<string, GroupedResultItem>>((acc, row) => {
      const key = `${row.customerId}-${row.nearestDate}`;
      if (!acc[key]) {
        acc[key] = {
          platformId: row.platformId,
          serviceName: row.serviceName,
          serviceUsedQuantity: row.serviceUsedQuantity,
          customerId: row.customerId,
          customerName: row.customerName,
          nearestDate: row.nearestDate,
          paymentDate: row.paymentDate,
          appointmentDate: row.appointmentDate
            ? moment.tz(row.appointmentDate, TIMEZONE_VN).format('HH:mm DD/MM/YYYY')
            : '',
          servedStaffName: row.servedStaffName,
          usedAt: row.usedAt,
        };
      }

      return acc;
    }, {});

    return Object.values(groupedResult);
  }

  async findOrder(platformId: number, page: number, limit: number, start?: Date, end?: Date) {
    return this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        status: {
          notIn: [OrderStatus.CANCELED, OrderStatus.NEW],
        },
        orderServicePayments: {
          some: {
            ...(!!start && end && {
              createdAt: {
                gte: start,
                lt: end,
              },
            }),
          },
        },
      },
      include: {
        branch: {
          select: {
            name: true,
            id: true,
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
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: [
        {
          orderType: 'asc',
        },
        {
          id: 'asc',
        },
      ],
      skip: page * limit,
      take: limit,
    });
  }

  async reportClinicUsagesRawDataUsingPrisma(platformId: number, filter: FilterClinicParams, limit: number, offset: number) {
    // Destructure date filters (from, to)
    const { from, to, serviceUsageId } = filter;

    const getOrderItems = async (orderIds, productIds) => this.prismaService.orderServiceItem.findMany({
      where: {
        orderId: {
          in: orderIds,
        },
        productId: {
          in: productIds,
        },
      },
      select: {
        orderId: true,
        productId: true,
        sellingPrice: true,
        discountRate: true,
        discountAmount: true,
        priceAfterDiscount: true,
      },
    });

    // Helper function to retrieve orders using orderIds
    const getOrders = async (orderIds: number[]) => this.prismaService.orderServiceOrder.findMany({
      where: {
        id: {
          in: orderIds,
        },
      },
      select: {
        id: true,
        code: true,
        branchId: true,
        orderServiceItems: {
          select: {
            productName: true,
            productId: true,
          },
        },
      },
    });

    // Helper function to retrieve products using productIds
    const getProducts = async (productIds: number[]) => this.prismaService.productServiceProduct.findMany({
      where: {
        id: {
          in: productIds,
        },
        ...allRecordsCondition,
      },
      select: {
        id: true,
        averageCompletionTime: true,
      },
    });

    // Get basic clinic usage information, including associated visit and product details
    const clinicUsages = await this.prismaService.clinicServiceServiceUsage.findMany({
      where: {
        platformId,
        status: ServiceUsage.DONE,
        ...(!!from && !!to && {
          createdAt: {
            gte: from,
            lte: to,
          },
        }),
        ...(!!serviceUsageId && {
          id: serviceUsageId,
        }),
      },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        createdById: true,
        quantity: true,
        visitId: true,
        product: {
          select: {
            orderId: true,
            productId: true,
            productName: true,
            comboName: true,
            comboId: true,
          },
        },
        visit: {
          select: {
            ClinicServiceReview: {
              select: {
                refId: true,
                rating: true,
                note: true,
                branch: {
                  select: {
                    name: true,
                  },
                },
              },
            },
            customerName: true,
            customerId: true,
            productService: {
              select: {
                name: true,
              },
            },
          },
        },
        createdByName: true,
      },
      orderBy: {
        createdAt: 'asc', // Sort by creation date in ascending order
      },
      skip: offset, // Apply pagination offset
      take: limit, // Limit the number of records returned
    });

    // Extract visitId, orderIds, productIds, and userIds for further processing
    const orderIds = clinicUsages.map((usage) => usage?.product?.orderId ?? -1);
    const productIds = clinicUsages.map((usage) => usage?.product?.productId ?? -1);
    const comboIds = clinicUsages.map((usage) => usage?.product?.comboId ?? -1);
    const userIds = clinicUsages.map((usage) => usage?.createdById ?? -1);

    const branches = await this.prismaService.authServiceUsersOnCategories.findMany({
      where: {
        userId: {
          in: userIds,
        },
        category: {
          categoryType: CategoryType.branch,
        },
      },
      select: {
        userId: true,
        categoryId: true,
        category: {
          select: {
            name: true,
            id: true,
          },
        },
      },
    });

    const nurseTitles = await this.prismaService.authServiceCategory.findMany({
      where: {
        name: {
          in: [
            TITLES.NURSE,
            TITLES.NURSE_CHIEF,
          ],
        },
      },
      select: {
        id: true,
      },
    });

    const nurseTitleIds = nurseTitles?.map((n) => n.id);

    // Fetch related data (orders, orderItems, products, and user commissions) concurrently
    const [orders, orderItems, products, userHaveCommissions] = await Promise.all([
      getOrders(orderIds),
      getOrderItems(orderIds, [...productIds, ...comboIds]),
      getProducts([...productIds, ...comboIds]),
      this.reportRepositoryHelper.singleQueryGetUserHaveCommissions([...productIds, ...comboIds], userIds, 2, nurseTitleIds || []),
    ]);

    // return result
    // getting data for report insert into table
    const result = clinicUsages.map((item) => {
      const productId = item?.product?.productId;
      const comboId = item?.product?.comboId;
      const orderId = item?.product?.orderId;
      const order = orders?.find((_orderItem) => _orderItem.id === orderId);

      // If order has branchId and nurse is at that branch, use the order's branch
      // Otherwise, use the first branch found for the nurse
      const userBranches = branches.filter((branch) => branch.userId === item.createdById);
      let foundBranch = null;

      if (order?.branchId) {
        // Check if the nurse is assigned to the order's branch
        foundBranch = userBranches.find((branch) => branch.categoryId === order.branchId);
      }

      // If no branch found from order, use the first branch for the nurse
      if (!foundBranch && userBranches.length > 0) {
        foundBranch = userBranches[0];
      }

      const branchId = foundBranch?.categoryId || 0;
      const branch = foundBranch?.category?.name ?? 'Không xác định';

      const userCommissions: UserHaveCommissions = userHaveCommissions.find((userCommission) => userCommission.userId === item.createdById);
      const commission = getStaffCommissionValid(userCommissions, productId, item.createdAt);
      const rating = item?.visit?.ClinicServiceReview?.find((ratingItem) => ratingItem.refId === item?.createdById);
      // eslint-disable-next-line max-len
      const orderItem = orderItems?.find((orderItemItem) => (comboId ? (orderItemItem?.productId === comboId && orderItemItem?.orderId === orderId) : (orderItemItem?.productId === productId && orderItemItem?.orderId === orderId)));

      let price = 0;
      if (orderItem) {
        price = orderItem.priceAfterDiscount;
      }
      const product = products?.find((productItem) => productId === productItem.id);
      const commissionRate = recipeCommissionRate(rating?.rating, rating?.note) ?? 0;
      const updatedAt = moment(item.createdAt);
      const createdAt = moment(item.updatedAt);
      const diff = updatedAt.diff(createdAt, 'hours', true);
      const originalCommission = (recipeCommissionOriginal(price, commission) ?? 0);
      const commissionReceived = ((commissionRate * originalCommission) * item.quantity);

      return {
        dateCreated: item?.createdAt?.toISOString(),
        branchName: branch,
        orderId,
        orderCode: order?.code,
        customerId: item?.visit?.customerId,
        customerName: item?.visit?.customerName,
        productServiceComboName: item?.product?.comboName ? item?.product?.comboName : item?.product?.productName,
        productServiceName: item?.product?.productName ? item?.product?.productName : '',
        productServiceId: item?.product?.productId,
        quantity: item?.quantity,
        createdByName: item?.createdByName,
        createdById: item?.createdById,
        createdByTitleName: userCommissions?.titleName,
        createdByTitleId: userCommissions?.titleId,
        averageCompletionTime: product?.averageCompletionTime,
        price,
        commission: originalCommission,
        ratingStar: rating?.rating,
        ratingNote: rating?.note,
        commissionRate,
        branchId,
        commissionReceived: commissionReceived || 0,
        startTime: item?.createdAt?.toISOString(),
        endTime: item?.updatedAt?.toISOString(),
        timeHours: diff ? Math.abs(parseFloat(diff.toFixed(2))) : 0,
      };
    });

    return result;
  }

  async reportStaffCommissionByOrderRawDataUsingPrisma(platformId: number, filter: FilterStaffCommissionByOrderParams, limit: number, offset: number) {
    const { from, to, orderCode } = filter;
    // first get all payment to get all orderId have payment

    const orderPayments = await this.prismaService.orderServicePayment.groupBy({
      by: ['orderId'], // Keep 'orderId' for grouping
      where: {
        platformId,
        ...((!!from || !!to) && {
          createdAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(orderCode && {
          order: {
            code: orderCode,
          },
        }),
      },
      _max: {
        createdAt: true, // Get the latest createdAt for each group
      },
      orderBy: {
        orderId: 'asc', // Add an orderBy clause
      },
      skip: offset,
      take: limit,
    });

    // get only orderId from payment
    const orderIds = orderPayments.map((payment) => payment.orderId);
    // main report flow. Start at order items then to all of relations to get report data
    let orderItems = await this.prismaService.orderServiceItem.findMany({
      where: {
        platformId,
        orderId: {
          in: orderIds,
        },
      },
      select: {
        sku: true,
        createdAt: true,
        productName: true,
        uomId: true,
        quantity: true,
        orderId: true,
        productId: true,
        priceAfterDiscount: true,
        sellingPrice: true,
        discountRate: true,
        discountAmount: true,
        order: {
          select: {
            code: true,
            referenceCode: true,
            creatorId: true,
            orderType: true,
            branch: {
              select: {
                name: true,
                id: true,
              },
            },
            customerId: true,
            customerName: true,
          },
        },
      },
    });

    const sorOrderRefCodes = orderItems.filter((orderItem) => orderItem.order.orderType === OrderType.SOR).map((orderItem) => orderItem.order.referenceCode).filter((code) => !!code);
    const orderSOs = await this.prismaService.orderServiceOrder.findMany({
      where: {
        code: { in: [...new Set(sorOrderRefCodes)] },
      },
      select: {
        code: true,
        id: true,
        referenceCode: true,
      },
    });

    orderItems = orderItems.map((orderItem) => ({
      ...orderItem,
      orderSO: orderItem.order.orderType === OrderType.SOR ? orderSOs.find((orderSO) => orderSO.code === orderItem.order.referenceCode) : null,
    }));

    const orderSOsRefCodes = orderSOs.map((orderSO) => orderSO.referenceCode).filter((code) => !!code);
    // Get ref codes
    const refCodes = orderItems.map((orderItem) => orderItem.order.referenceCode).filter((code) => !!code);
    const codes = orderItems.map((orderItem) => orderItem.order.code).filter((code) => !!code);
    // const SKUs = orderItems.map((orderItem) => orderItem.sku).filter((sku) => !!sku);
    const uomIds = orderItems.map((orderItem) => orderItem.uomId).filter((id) => !!id);
    const productIds = orderItems.map((orderItem) => orderItem.productId).filter((id) => !!id);

    const [clinicPrescriptions, uoms] = await Promise.all([
      this.reportRepositoryHelper.singleQueryGetClinicServicePrescriptions(
        [...new Set([...refCodes, ...codes, ...orderSOsRefCodes])],
      ), // The product code have to include in Prescriptions products (MOST requirement from BA)
      this.reportRepositoryHelper.singleQueryGetUoms(uomIds), // Get uom data from id
    ]);

    const userIds = clinicPrescriptions.map((clinicPrescription) => clinicPrescription.createdById).filter((id) => !!id);
    const [userHaveCommissions, userTitles] = await Promise.all([
      this.reportRepositoryHelper.singleQueryGetUserHaveCommissions(productIds, userIds, 1), // Get commission of all doctor with type = 1 ( for order only )
      this.reportRepositoryHelper.singleQueryGetUserTitleOnAuthServiceUsersOnCategories(userIds), // Get commission of all doctor with type = 1 ( for order only )
    ]);

    // clean orderItems not have sku valid on clinic_service_prescription_items and not have refCode from clinic_service_prescriptions (MOST requirement from BA)
    const cleanedOrderItems = orderItems.filter((orderItem) =>
      orderItem.order.orderType === OrderType.SOR ||
      (clinicPrescriptions.find((clinicPrescription) => clinicPrescription?.createdById && clinicPrescription?.code === orderItem?.order?.referenceCode
        && clinicPrescription?.items.find((item) => item.sku === orderItem.sku && item.prescriptionId === clinicPrescription.id))
      ));

    return {
      orderPayments,
      cleanedOrderItems,
      clinicPrescriptions,
      userHaveCommissions,
      userTitles,
      uoms,
    };
  }

  async getProducts(platformId: number, productIds: number[]) {
    return this.prismaService.productServiceProduct.findMany({
      where: {
        platformId,
        id: {
          in: productIds,
        },
        ...allRecordsCondition,
      },
      select: {
        id: true,
        name: true,
        commissionUnit: true,
        commissions: {
          where: {
            isActive: true,
          },
          select: {
            commissionCash: true,
            commissionRate: true,
            titleId: true,
            start: true,
            end: true,
          },
        },
      },
    });
  }

  async getReportType(platformId: number, codeReport: string) {
    return this.prismaService.reportServiceReportType.findFirst({
      where: {
        platformId,
        code: codeReport,
      },
      select: {
        reportServiceCommissionTitle: {
          select: {
            titleId: true,
          },
        },
      },
    });
  }

  async reportStaffCommissionByOrder(platformId: number, filter: FilterStaffCommissionByOrderParams, limit: number, page: number) {
    const rawData = await this.reportStaffCommissionByOrderRawDataUsingPrisma(
      platformId,
      {
        from: filter.from,
        to: filter.to,
        orderCode: filter.orderCode,
      },
      limit,
      page * limit,
    );

    const {
      orderPayments,
      clinicPrescriptions,
      userHaveCommissions,
      userTitles,
      uoms,
      cleanedOrderItems,
    } = rawData;

    const result = [];
    for (const cleanedOrderItem of cleanedOrderItems) {
      let item: any = { ...cleanedOrderItem };
      let type = item.order.orderType; // SOR is return order, OS success is order

      // At the SOR, need to get the original order item and calculate like the SO but in type SOR
      if (type === OrderType.SOR) {
        if (!item.order.referenceCode) {
          continue;
        }
        // Get the original order item in result
        let itemSO = cleanedOrderItems.find((searchItem) =>
          searchItem.order.code === item.order.referenceCode && searchItem.order.orderType === OrderType.SO && searchItem.productId === item.productId);
        if (!itemSO) {
          // Get the original order item in database
          const orderSO = await this.prismaService.orderServiceOrder.findFirst({
            where: {
              code: item.order.referenceCode,
              orderType: OrderType.SO,
            },
            select: {
              id: true,
              orderType: true,
            },
          });
          const orderSOId = orderSO?.id;
          itemSO = await this.prismaService.orderServiceItem.findFirst({
            where: {
              ...((!!filter.from || !!filter.to) && {
                createdAt: {
                  ...(!!filter.from && { gte: filter.from }),
                  ...(!!filter.to && { lte: filter.to }),
                },
              }),
              orderId: orderSOId,
              productId: item.productId,
            },
            select: {
              sku: true,
              createdAt: true,
              productName: true,
              uomId: true,
              sellingPrice: true,
              discountRate: true,
              discountAmount: true,
              quantity: true,
              orderId: true,
              productId: true,
              priceAfterDiscount: true,
              order: {
                select: {
                  code: true,
                  referenceCode: true,
                  creatorId: true,
                  orderType: true,
                  branch: {
                    select: {
                      name: true,
                      id: true,
                    },
                  },
                  customerId: true,
                  customerName: true,
                  orderServicePayments: {
                    select: {
                      createdAt: true,
                    },
                  },
                },
              },
            },
          });
        }

        item = {
          ...itemSO,
          order: {
            ...itemSO?.order,
            code: item?.order?.code,
            orderType: OrderType.SOR,
          },
          quantity: item.quantity * -1,
        };
        type = OrderType.SOR;
      }
      const orderRefCode = item.order.referenceCode;
      const { uomId } = item;
      const { productId } = item;
      const payment = orderPayments.find((paymentItem) => paymentItem.orderId === item.orderId || paymentItem.orderId === item?.orderSO?.id);
      const clinicPrescription = clinicPrescriptions.find((clinicPrescriptionItem) => clinicPrescriptionItem.code === (item?.order?.referenceCode ?? item?.order?.code));
      const doctorId = clinicPrescription?.createdById;
      const price = item?.priceAfterDiscount ?? 0;
      if (price === 0) continue;
      const uom = uoms.find((uomItem) => uomItem.id === uomId);
      const userCommissions: UserHaveCommissions = userHaveCommissions.find((userCommission) => userCommission.userId === clinicPrescription?.createdById);

      const commission = getStaffCommissionValid(userCommissions, productId, item.createdAt);

      const userTitle = userTitles.find((userTitleItem) => userTitleItem.userId === doctorId && userTitleItem.category.categoryType === CategoryType.title);
      const commissionReceived = recipeCommissionReceived(price, commission, item.quantity);

      // Not accept any order without clinic prescription
      if (!clinicPrescription) {
        continue;
      }

      result.push({
        dateCreatedAt: payment?._max?.createdAt || item.createdAt,
        code: item.order.code,
        refCode: orderRefCode,
        orderType: item.order.orderType,
        customerId: item.order.customerId,
        customerName: item.order.customerName,
        createdById: clinicPrescription?.createdById,
        createdByName: clinicPrescription?.createdByName,
        createdByTitleName: userTitle?.category?.name,
        createdByTitleId: userTitle?.categoryId,
        branchName: item.order.branch?.name,
        branchId: item.order.branch?.id,
        sku: item.sku,
        productId,
        productName: item.productName,
        uomId: item.uomId,
        uomName: uom?.name ?? '',
        quantity: (() => {
          if (!cleanedOrderItem.quantity) return 0;
          if (type === OrderType.SOR) return cleanedOrderItem.quantity * -1;
          return cleanedOrderItem.quantity;
        })(),
        price,
        commissionRate: commission?.commissionRate ?? 0,
        commissionCash: commission?.commissionCash ?? 0,
        commissionReceived: commissionReceived || 0,
      });
    }

    return result;
  }

  async reportFirstOrderCommissionV2(filter: FilterReportFirstOrderCommissionsParams) {
    const reportCode = REPORT_TYPES.REPORT_TYPE_1.code;
    const vipServiceTypeCodes = [
      VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code,
      VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_5.code,
      VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_6.code,
    ];

    const {
      platformId, from, to, offset, limit, customerId
    } = filter;
    const reportType = await this.prismaService.reportServiceReportType.findFirst({
      where: {
        code: reportCode,
      },
    });

    const reportId = reportType.id;

    // first order commissiom
    // 1. Get all first order of customers
    // 2. Get all first order of customers with payment in the range
    // 3. Get all first order of customers with payment in the range and platformId = 1 and orderType = SO
    // 4. Only accept the order item has productId in the list of vip_service product
    const query = this.prismaService.kysely
      .with('latestPayments', (qb) => qb
        .selectFrom('orderServicePayments')
        .select(({ fn }) => [
          'orderId',
          fn.max('createdAt').as('createdAt'),
        ])
        .groupBy('orderId'))
      // Chỉ lấy các ngày có mua hàng trong khoảng thời gian filter
      .with('dailyPurchases', (eb) => eb
        .selectFrom('orderServiceOrders as orders')
        .select([
          'orders.customerId',
          sql<Date>`DATE(payments.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('paymentDate'),
        ])
        .innerJoin('orderServiceItems as items', 'items.orderId', 'orders.id')
        .innerJoin('latestPayments as payments', 'payments.orderId', 'orders.id')
        .where('orders.isActive', '=', true)
        .$if(!!customerId, (qb) => qb.where('orders.customerId', '=', customerId))
        .$if(!!from && !!to, (qb) =>
          qb.where('payments.createdAt', '>=', from)
            .where('payments.createdAt', '<', to))
        .groupBy([
          'orders.customerId',
          sql<Date>`DATE(payments.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
        ])
        .having((sub) => sub.fn.sum(
          sub.case()
            .when(sql<string>`CAST(orders.order_type AS TEXT)`, '=', 'SO')
            .then(sub.ref('items.quantity'))
            .else(sub.neg('items.quantity'))
            .end(),
        ), '>', 0))
      // Tạo bảng tạm với các đơn hàng đầu tiên
      .with('firstPurchases', (qb) => qb
        .selectFrom('dailyPurchases as dp')
        .select([
          'dp.customerId',
          'dp.paymentDate',
        ])
        .distinct()
        .where((eb2) => eb2.not(eb2.exists(
          eb2.selectFrom('orderServiceOrders as o')
            .leftJoin('orderServiceItems as i', 'i.orderId', 'o.id')
            .leftJoin('orderServicePayments as p', 'p.orderId', 'o.id')
            .select('o.customerId')
            .where('o.customerId', '=', eb2.ref('dp.customerId'))
            .where('o.isActive', '=', true)
            .where(sql<Date>`DATE(p.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`, '<', eb2.ref('dp.paymentDate'))
            .groupBy([
              'o.customerId',
              sql<Date>`DATE(p.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
            ])
            .having((sub) => sub.fn.sum(
              eb2.case()
                .when(sql<string>`CAST(o.order_type AS TEXT)`, '=', 'SO')
                .then(sub.ref('i.quantity'))
                .else(sub.neg('i.quantity'))
                .end(),
            ), '>', 0),
        ))))

      // Chi tiết các đơn hàng đầu tiên
      .with('firstOrderRaw', (qb) => qb
        .selectFrom('orderServiceOrders as orders')
        .innerJoin('latestPayments as payments', 'payments.orderId', 'orders.id')
        .innerJoin('firstPurchases as fp', (join) =>
          join.onRef('fp.customerId', '=', 'orders.customerId')
            .onRef(sql<Date>`DATE(payments.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`, '=', 'fp.paymentDate'))
        .select([
          'orders.id as orderId',
          'orders.visitId',
          'orders.customerId',
          'orders.customerName',
          'orders.customerPhone',
          'orders.customerEmail',
          'orders.code as orderCode',
          'payments.createdAt as paidAt',
        ])
        .where('orders.isActive', '=', true))

      // Tổng hợp order_codes
      .with('orderCodesMerged', (qb) => qb
        .selectFrom('firstOrderRaw')
        .select([
          'customerId',
          sql<string>`STRING_AGG(DISTINCT order_code, ', ')`.as('orderCodes'),
          sql<number>`MIN(visit_id)`.as('representativeVisitId'),
        ])
        .groupBy('customerId'))

      // Chi tiết các sản phẩm của đơn đầu tiên theo từng order_id
      .with('firstPurchaseItems', (qb) => qb
        .selectFrom('orderServiceOrders as orders')
        .innerJoin('orderServiceItems as items', 'items.orderId', 'orders.id')
        .innerJoin('latestPayments as payments', 'payments.orderId', 'orders.id')
        .innerJoin('firstPurchases as fp', (join) =>
          join.onRef('fp.customerId', '=', 'orders.customerId')
            .onRef(sql<Date>`DATE(payments.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`, '=', 'fp.paymentDate'))
        .select((sub) => [
          'orders.customerId',
          'items.productId',
          'items.productName',
          'items.priceAfterDiscount',
          sub.case()
            .when(sql<string>`CAST(orders.order_type AS TEXT)`, '=', 'SO')
            .then(sub.ref('items.quantity'))
            .else(sub.neg('items.quantity'))
            .end()
            .as('itemQuantity'),
        ])
        .where('orders.isActive', '=', true))

      // Tổng hợp thông tin sản phẩm
      .with('aggregatedItems', (qb) => qb
        .selectFrom('firstPurchaseItems as fpi')
        .select([
          'fpi.customerId',
          'fpi.productId',
          'fpi.productName',
          'fpi.priceAfterDiscount',
          sql<number>`SUM(fpi.item_quantity)`.as('netQuantity'),
        ])
        .groupBy([
          'fpi.customerId',
          'fpi.productId',
          'fpi.productName',
          'fpi.priceAfterDiscount',
        ])
        .having(sql<number>`SUM(fpi.item_quantity)`, '>', 0))

      // Tính tổng tiền cho mỗi khách hàng - đã sửa để tính chính xác tổng tiền
      .with('customerTotals', (qb) => qb
        .selectFrom('aggregatedItems')
        .select([
          'customerId',
          sql<number>`SUM(net_quantity * price_after_discount)`.as('totalAmount'),
        ])
        .groupBy('customerId'))

      // Thông tin chi tiết của đơn đầu tiên
      .with('firstOrderDetails', (qb) => qb
        .selectFrom('firstOrderRaw as forFirst')
        .innerJoin('customerTotals as ct', 'ct.customerId', 'forFirst.customerId')
        .innerJoin('orderCodesMerged as ocm', 'ocm.customerId', 'forFirst.customerId')
        .leftJoin('customerServiceCustomers as customers', 'customers.id', 'forFirst.customerId')
        .leftJoin('authServiceUsers as users', 'users.id', 'customers.creatorId')
        .select([
          'ocm.representativeVisitId as visitId',
          'forFirst.customerId',
          'forFirst.customerName',
          'forFirst.customerPhone',
          'forFirst.customerEmail',
          'customers.creatorId as customerCreatorId',
          'users.name as customerCreatorName',
          'ocm.orderCodes',
          'ct.totalAmount',
          sql<Date>`MAX(for_first.paid_at)`.as('paidAt'),
        ])
        .groupBy([
          'ocm.representativeVisitId',
          'forFirst.customerId',
          'forFirst.customerName',
          'forFirst.customerPhone',
          'forFirst.customerEmail',
          'customers.creatorId',
          'users.name',
          'ocm.orderCodes',
          'ct.totalAmount',
        ]))

      .with('commissionTitles', (eb) => eb
        .selectFrom('reportServiceCommissionTitles as commissionTitles')
        .leftJoin('authServiceCategories as categories', 'categories.id', 'commissionTitles.titleId')
        .where('commissionTitles.reportId', '=', reportId)
        .where('commissionTitles.platformId', '=', platformId)
        .where('categories.platformId', '=', platformId)
        .select([
          'commissionTitles.titleId as titleId',
          'categories.name as titleName',
        ]))

      .with('allCustomerProducts', (qb) => qb
        .selectFrom('firstOrderRaw as forProd')
        .innerJoin('aggregatedItems as ai', 'ai.customerId', 'forProd.customerId')
        .distinct()
        .select([
          'forProd.customerId',
          'ai.productId',
          'ai.productName',
          'ai.netQuantity',
        ]))
      .selectFrom('firstOrderDetails as fo')
      .innerJoin('allCustomerProducts as acp', 'acp.customerId', 'fo.customerId')
      .leftJoin('authServicesUsersCategories as usersCategories', 'usersCategories.userId', 'fo.customerCreatorId')
      .leftJoin('commissionTitles', 'commissionTitles.titleId', 'usersCategories.categoryId')
      .leftJoin('reportServiceVipServices as vipServices', 'vipServices.productId', 'acp.productId')
      .leftJoin('reportServiceVipServiceTypes as vipServiceTypes', (join) =>
        join.onRef('vipServiceTypes.id', '=', 'vipServices.type')
        // .on('vipServiceTypes.code', 'in', vipServiceTypeCodes)
      )
      .leftJoin('reportServiceCommissionOrderAmounts as commissionOrderAmounts', (join) => join
        .onRef('commissionOrderAmounts.minAmount', '<=', 'fo.totalAmount')
        .onRef('commissionOrderAmounts.maxAmount', '>', 'fo.totalAmount')
        .on('commissionOrderAmounts.reportId', '=', reportId))
      .leftJoin('reportServiceVipServiceTypeCommissionAmounts as vipServiceTypeCommissionAmounts', (join) => join
        .onRef('vipServiceTypeCommissionAmounts.serviceTypeId', '=', 'vipServiceTypes.id')
        .on('vipServiceTypeCommissionAmounts.reportId', '=', reportId))
      .where('acp.netQuantity', '>', 0)
      .where('commissionTitles.titleId', 'is not', null)
      .where((eb2) => eb2.or([
        eb2.eb('vipServiceTypes.code', 'in', vipServiceTypeCodes),
        eb2.eb('vipServiceTypes.code', 'is', null),
      ]))
      .selectAll('fo')
      .select((eb2) => [
        'fo.visitId as orderId',
        'fo.orderCodes as orderCode',
        'commissionOrderAmounts.commissionAmount as orderBasedCommissionAmount',
        'commissionTitles.titleId as customerCreatorTitleId',
        'commissionTitles.titleName as customerCreatorTitleName',
        'vipServiceTypes.id as vipServiceTypeId',
        'vipServiceTypes.code as vipServiceTypeCode',
        'vipServiceTypeCommissionAmounts.commissionAmount as vipServiceTypeCommissionAmount',
        eb2.case()
          .when('vipServiceTypes.id', 'is', null)
          .then(null)
          .else(
            eb2.fn.jsonAgg(
              jsonBuildObject({
                productId: eb2.ref('acp.productId'),
                productName: eb2.ref('acp.productName'),
                quantity: eb2.ref('acp.netQuantity'),
              }),
            ),
          )
          .end()
          .as('commissionProducts'),
      ])
      .distinctOn('fo.customerId')
      .groupBy([
        'fo.visitId',
        'fo.orderCodes',
        'fo.customerId',
        'fo.customerName',
        'fo.customerPhone',
        'fo.customerEmail',
        'fo.paidAt',
        'fo.customerCreatorId',
        'fo.customerCreatorName',
        'fo.totalAmount',
        'commissionTitles.titleId',
        'commissionTitles.titleName',
        'vipServiceTypes.id',
        'vipServiceTypes.code',
        'commissionOrderAmounts.commissionAmount',
        'vipServiceTypeCommissionAmounts.commissionAmount',
      ])
      .orderBy('fo.customerId')
      .orderBy(sql`COALESCE(vip_service_types.id, 0)`, 'desc');

    return query.offset(offset).limit(limit).execute();
  }

  async reportFirstOrderCommission(filter: FilterReportFirstOrderCommissionsParams) {
    const reportCode = REPORT_TYPES.REPORT_TYPE_1.code;
    const vipServiceTypeCode = VIP_SERVICE_TYPES.VIP_SERVICE_TYPE_1.code;

    const {
      platformId, customerId, from, to, offset, limit,
    } = filter;
    const reportType = await this.prismaService.reportServiceReportType.findFirst({
      where: {
        code: reportCode,
      },
    });

    const reportId = reportType.id;

    // first order commissiom
    // 1. Get all first order of customers
    // 2. Get all first order of customers with payment in the range
    // 3. Get all first order of customers with payment in the range and platformId = 1 and orderType = SO
    // 4. Only accept the order item has productId in the list of vip_service product
    const query = this.prismaService.kysely
      .with('firstOrders', (eb) => eb
        .selectFrom('orderServiceOrders as orders')
        .selectAll('orders')
        .leftJoin('orderServicePayments as payments', 'payments.orderId', 'orders.id')
        .where('orders.platformId', '=', platformId)
        .where(sql<string>`CAST("orders"."order_type" AS TEXT)`, '=', 'SO')
        .where((qb) => qb.or([
          qb.eb(sql<string>`CAST("orders"."status" AS TEXT)`, '=', 'PAID'),
          qb.eb(sql<string>`CAST("orders"."status" AS TEXT)`, '=', 'EXPORTED'),
        ]))
        .$if(!!customerId, (qb) => qb.where('orders.customerId', '=', customerId))
        .$if(!!from && !!to, (qb) =>
          qb.where('payments.createdAt', '>=', from)
            .where('payments.createdAt', '<', to))
        .where((eb2) => eb2.not(eb2.exists(
          eb2.selectFrom('orderServiceOrders as prevOrders')
            .leftJoin('orderServicePayments as prevPayments', 'prevPayments.orderId', 'prevOrders.id')
            .select('prevOrders.id')
            .where('prevOrders.customerId', '=', eb2.ref('orders.customerId'))
            .where('prevPayments.createdAt', '<', eb2.ref('payments.createdAt'))
            .where(sql<string>`CAST("prev_orders"."order_type" AS TEXT)`, '=', 'SO')
            .where((qb) => qb.or([
              qb.eb(sql<string>`CAST("prev_orders"."status" AS TEXT)`, '=', 'PAID'),
              qb.eb(sql<string>`CAST("prev_orders"."status" AS TEXT)`, '=', 'EXPORTED'),
            ])),
        ))))

      .with('firstOrdersDetail', (eb) => eb
        .selectFrom('firstOrders as orders')
        .leftJoin('orderServicePayments as payments', 'payments.orderId', 'orders.id')
        .leftJoin('customerServiceCustomers as customers', 'customers.id', 'orders.customerId')
        .leftJoin('authServiceUsers as users', 'users.id', 'customers.creatorId')
        .select([
          'orders.customerId as customerId',
          'orders.id as orderId',
          'orders.code as orderCode',
          'orders.customerName as customerName',
          'orders.customerPhone as customerPhone',
          'orders.customerEmail as customerEmail',
          'payments.createdAt as paidAt',
          'users.id as customerCreatorId',
          'users.name as customerCreatorName',
          sql<bigint>`orders.total_amount`.as('totalAmount'),
        ]))

      .with('commissionTitles', (eb) => eb
        .selectFrom('reportServiceCommissionTitles as commissionTitles')
        .leftJoin('authServiceCategories as categories', 'categories.id', 'commissionTitles.titleId')
        .where('commissionTitles.reportId', '=', reportId)
        .where('commissionTitles.platformId', '=', platformId)
        .where('categories.platformId', '=', platformId)
        .select([
          'commissionTitles.titleId as titleId',
          'categories.name as titleName',
        ]))

      .with('mainQuery', (eb) => eb
        .selectFrom('firstOrdersDetail as orders')
        .leftJoin('orderServiceItems as items', 'items.orderId', 'orders.orderId')
        .leftJoin('authServicesUsersCategories as usersCategories', 'usersCategories.userId', 'orders.customerCreatorId')
        .leftJoin('commissionTitles', 'commissionTitles.titleId', 'usersCategories.categoryId')
        .leftJoin('reportServiceVipServices as vipServices', 'vipServices.productId', 'items.productId')
        .leftJoin('reportServiceVipServiceTypes as vipServiceTypes', 'vipServiceTypes.id', 'vipServices.type')
        .leftJoin('reportServiceCommissionOrderAmounts as commissionOrderAmounts', (join) => join
          .onRef('commissionOrderAmounts.minAmount', '<=', 'orders.totalAmount')
          .onRef('commissionOrderAmounts.maxAmount', '>', 'orders.totalAmount')
          .on('commissionOrderAmounts.reportId', '=', reportId))
        .leftJoin('reportServiceVipServiceTypeCommissionAmounts as vipServiceTypeCommissionAmounts', (join) => join
          .onRef('vipServiceTypeCommissionAmounts.serviceTypeId', '=', 'vipServiceTypes.id')
          .on('vipServiceTypeCommissionAmounts.reportId', '=', reportId))
        .selectAll('orders')
        .distinctOn('orders.orderId')
        .select((eb2) => [
          'commissionOrderAmounts.commissionAmount as orderBasedCommissionAmount',
          'commissionTitles.titleId as customerCreatorTitleId',
          'commissionTitles.titleName as customerCreatorTitleName',
          'vipServiceTypes.id as vipServiceTypeId',
          'vipServiceTypes.code as vipServiceTypeCode',
          'vipServiceTypeCommissionAmounts.commissionAmount as vipServiceTypeCommissionAmount',
          eb2.case()
            .when('vipServiceTypes.id', 'is', null)
            .then(null)
            .else(
              eb2.fn.jsonAgg(
                jsonBuildObject({
                  id: eb2.ref('items.id'),
                  productId: eb2.ref('items.productId'),
                  productName: eb2.ref('items.productName'),
                  quantity: eb2.ref('items.quantity'),
                }),
              ),
            )
            .end()
            .as('commissionProducts'),
        ])
        .where('commissionTitles.titleId', 'is not', null)
        .where((eb2) => eb2.or([
          eb2.eb('vipServiceTypes.code', '=', vipServiceTypeCode),
          eb2.eb('vipServiceTypes.code', 'is', null),
        ]))
        .groupBy([
          'orders.orderId',
          'orders.orderCode',
          'orders.customerId',
          'orders.customerName',
          'orders.customerPhone',
          'orders.customerEmail',
          'orders.paidAt',
          'orders.customerCreatorId',
          'orders.customerCreatorName',
          'orders.totalAmount',
          'commissionTitles.titleId',
          'commissionTitles.titleName',
          'vipServiceTypes.id',
          'vipServiceTypes.code',
          'commissionOrderAmounts.commissionAmount',
          'vipServiceTypeCommissionAmounts.commissionAmount',
        ]))
      .selectFrom('mainQuery')
      .selectAll();

    return query.offset(offset).limit(limit).execute();
  }

  async deleteCommissionRevenueConsultantByOrderCode(platformId: number, orderCodes: string[]) {
    return this.prismaWrite.reportServiceCommissionRevenueConsultant.deleteMany({
      where: {
        platformId,
        orderCode: {
          in: orderCodes,
        },
      },
    });
  }

  async updateCommissionRevenueConsultantByOrderCode(
    platformId: number,
    orderCodes: string[],
    result: Prisma.ReportServiceCommissionRevenueConsultantCreateManyInput[],
  ) {
    return this.prismaWrite.$transaction(async (trx) => {
      await trx.reportServiceCommissionRevenueConsultant.deleteMany({
        where: {
          platformId,
          orderCode: {
            in: orderCodes,
          },
        },
      });

      return trx.reportServiceCommissionRevenueConsultant.createMany({ data: result });
    }, {
      timeout: 60000,
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  }

  async deleteStaffOrderCommissionByOrderCode(orderCode: string) {
    return this.prismaWrite.reportServiceStaffOrderCommission.deleteMany({
      where: {
        code: orderCode,
      },
    });
  }

  async updateStaffOrderCommissionByOrderCode(result: Prisma.ReportServiceStaffOrderCommissionCreateManyInput[]) {
    await this.prismaWrite.reportServiceStaffOrderCommission.createMany({
      data: result,
      skipDuplicates: true,
    });
  }

  async deleteFirstOrderCommissionByCustomerId(platformId: number, customerId: number) {
    return this.prismaWrite.reportServiceFirstOrderCommission.deleteMany({
      where: {
        platformId,
        customerId,
      },
    });
  }

  async updateFirstOrderCommissionByOrderCode(result: Prisma.ReportServiceFirstOrderCommissionCreateManyInput[]) {
    await this.prismaWrite.reportServiceFirstOrderCommission.createMany({
      data: result,
      skipDuplicates: true,
    });
  }

  async updateClinicUsageReport(
    orderId: number,
    productId: number,
    result: Prisma.ReportServiceClinicUsageCreateManyInput[],
  ) {
    return this.prismaWrite.$transaction(async (trx) => {
      await trx.reportServiceClinicUsage.deleteMany({
        where: {
          orderId,
          productServiceId: productId,
        },
      });

      return trx.reportServiceClinicUsage.createMany({ data: result });
    });
  }

  async createDiagnosisAndSymptomLog(platformId: number, visitId: number, diagnosis: string[], symptom: string[]) {
    return this.prismaWrite.reportServiceDiagnosisAndSymptomLog.create({
      data: {
        platformId,
        visitId,
        diagnosis,
        symptom,
      },
    });
  }
}
