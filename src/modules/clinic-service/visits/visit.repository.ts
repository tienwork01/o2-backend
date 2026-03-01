import { COMMON_CONSTANT, SortOrder } from '@n-constants';
import { MOBILE_USERS_TITLE_NAME } from '@n-constants/common.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import {
  Prisma,
  ServiceUsage,
  VisitMovementStatus,
  VisitType,
} from '@prisma/client';
import { sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import moment from 'moment-timezone';
import { UpdateVisitComplainStatusParam } from './dto/update-visit-complain-status';
import { UpdateVisitPeelTimeParams } from './dto/update-visit-peel-time.dto';

@Injectable()
export class VisitRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async create(
    data: Prisma.ClinicServiceVisitUncheckedCreateInput,
    movement: Prisma.ClinicServiceVisitMovementUncheckedCreateWithoutVisitInput,
    requestedStaffs?: Prisma.ClinicServiceRequestedStaffCreateManyVisitInput[],
  ) {
    const createData = requestedStaffs
      ? {
        ...data,
        requestedStaffs: {
          createMany: {
            data: requestedStaffs,
          },
        },
      }
      : data;

    return this.txHost.tx.clinicServiceVisit.create({
      select: {
        id: true,
        index: true,
        customerId: true,
        customerName: true,
        customerPhone: true,
        pin: true,
        checkupCount: true,
        productServiceId: true,
        referenceCode: true,
        appointmentStatus: true,
        appointmentNote: true,
        createdAt: true,
        productService: true,
        requestedStaffs: {
          select: {
            id: true,
            staffId: true,
            staffName: true,
            staffPhone: true,
            staffTitle: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        visitMovements: true,
        branch: true,
      },
      data: {
        ...createData,
        visitMovements: {
          create: movement,
        },
      },
    });
  }

  async getLastVisitCheckupCount(platformId: number, customerId: number): Promise<number> {
    const lastVisit = await this.prismaService.clinicServiceVisit.findFirst({
      where: {
        platformId,
        customerId,
      },
      orderBy: {
        createdAt: SortOrder.DESC,
      },
      select: {
        checkupCount: true,
      },
    });

    return lastVisit?.checkupCount ?? 0;
  }

  async getLastVisitCheckupCountByCountingPrescriptionInVisit(platformId: number, customerId: number): Promise<number> {
    const count = await this.prismaService.clinicServiceVisit.count({
      where: {
        platformId,
        customerId,
        ClinicServicePrescription: {
          some: {},
        },
      },
    });

    return count;
  }

  async getOne(platformId: number, visitId: number, include?: Prisma.ClinicServiceVisitInclude) {
    return this.prismaService.clinicServiceVisit.findFirst({
      where: {
        platformId,
        id: visitId,
      },
      include,
    });
  }

  async updateProductService(
    platformId: number,
    visitId: number,
    productServiceId?: number,
  ) {
    return this.txHost.tx.clinicServiceVisit.update({
      where: {
        platformId,
        id: visitId,
      },
      data: {
        productServiceId: productServiceId ?? null,
      },
      select: {
        productServiceId: true,
        productService: true,
      },
    });
  }

  async updateCustomerPeelInteractionTime(
    platformId: number,
    visitId: number,
    data: UpdateVisitPeelTimeParams,
  ) {
    const { customerPeelInteractionTime } = data;

    return this.txHost.tx.clinicServiceVisit.update({
      where: {
        platformId,
        id: visitId,
      },
      data: {
        customerPeelInteractionTime,
      },
    });
  }

  async updateRequestedStaff(
    platformId: number,
    visitId: number,
    staffsToCreate: Prisma.ClinicServiceRequestedStaffUncheckedCreateWithoutVisitInput[],
    staffIdsToDelete: number[],
  ) {
    return this.txHost.tx.clinicServiceVisit.update({
      where: {
        platformId,
        id: visitId,
      },
      data: {
        requestedStaffs: {
          ...(staffsToCreate.length && {
            upsert: staffsToCreate.map((staffToCreate) => ({
              where: {
                platformId_visitId_staffId: {
                  staffId: staffToCreate.staffId,
                  visitId,
                  platformId,
                },
              },
              create: staffToCreate,
              update: { ...staffToCreate, isActive: true },
            })),
          }),
          ...(staffIdsToDelete.length && {
            updateMany: {
              where: {
                platformId,
                visitId,
                staffId: {
                  in: staffIdsToDelete,
                },
              },
              data: {
                isActive: false,
              },
            },
          }),
        },
      },
      include: {
        requestedStaffs: {
          where: {
            isActive: true,
          },
          include: {
            staffTitle: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });
  }

  async deleteRequestedStaff(platformId: number, visitId: number) {
    return this.prismaService.clinicServiceVisit.update({
      where: {
        platformId,
        id: visitId,
      },
      data: {
        requestedStaffs: {
          updateMany: {
            where: {
              visitId,
              platformId,
              isActive: true,
            },
            data: {
              isActive: false,
            },
          },
        },
      },
    });
  }

  async delete(platformId: number, visitId: number) {
    return this.prismaService.$transaction([
      this.prismaService.clinicServiceVisit.update({
        data: {
          isActive: false,
          visitMovements: {
            updateMany: {
              where: {
                isActive: true,
              },
              data: {
                isActive: false,
              },
            },
          },
        },
        where: {
          platformId,
          id: visitId,
        },
      }),
      this.prismaService.clinicServiceVisitSummary.delete({
        where: {
          visitId,
        },
      }),
      this.prismaService.clinicServiceFormResponse.updateMany({
        where: {
          referenceCode: visitId.toString(),
        },
        data: {
          referenceCode: null,
        },
      }),
    ]);
  }

  async close(platformId: number, visitId: number) {
    return this.prismaService.clinicServiceVisit.update({
      data: {
        visitMovements: {
          updateMany: {
            where: {
              isActive: true,
            },
            data: {
              isActive: false,
              status: VisitMovementStatus.SERVED,
              end: new Date(),
            },
          },
        },
      },
      where: {
        platformId,
        id: visitId,
      },
    });
  }

  async updateVisitType(platformId: number, visitId: number, visitType: VisitType) {
    return this.prismaService.clinicServiceVisit.update({
      where: {
        platformId,
        id: visitId,
      },
      data: {
        visitType,
      },
      select: {
        id: true,
        visitType: true,
      },
    });
  }

  async countVisitHistories(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisit.count({
      where: {
        platformId,
        customerId,
      },
    });
  }

  async getVisitHistories(
    platformId: number,
    customerId: number,
    includedPrescription = false,
    offset?: number,
    limit?: number,
  ) {
    // #todo: Join with Ho so benh an to det createdBy
    return this.prismaService.clinicServiceVisit.findMany({
      where: {
        platformId,
        customerId,
      },
      include: {
        ...(includedPrescription && {
          ClinicServicePrescription: true,
        }),
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: SortOrder.DESC,
      },
      ...(!!offset && { skip: offset }),
      ...(!!limit && { take: limit }),
    });
  }

  async getVisitIdsByCustomerId(platformId: number, customerId: number, offset?: number, limit?: number) {
    return this.prismaService.clinicServiceVisit.findMany({
      where: {
        platformId,
        customerId,
      },
      select: {
        id: true,
      },
      orderBy: {
        createdAt: SortOrder.DESC,
      },
      ...(!!offset && { skip: offset }),
      ...(!!limit && { take: limit }),
    });
  }

  async incrementCheckupCount(platformId: number, visitId: number): Promise<void> {
    await this.prismaService.clinicServiceVisit.update({
      where: {
        id: visitId,
        platformId,
      },
      data: {
        checkupCount: {
          increment: 1,
        },
      },
    });
  }

  async getAllVisitImagesByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.kysely
      .selectFrom('clinicServiceVisits as visit')
      .rightJoin('clinicServiceImage as image', 'image.visitId', 'visit.id')
      .select([
        'image.url',
        'image.type',
        'image.createdAt',
      ])
      .where('visit.customerId', '=', customerId)
      .where('visit.platformId', '=', platformId)
      .where('image.isActive', '=', true)
      .execute();
  }

  async findMostRecentCheckupByCustomerId(platformId: number, customerId: number, excludeVisitIds?: number[]) {
    return this.prismaService.clinicServiceVisit.findFirst({
      where: {
        platformId,
        customerId,
        isActive: true,
        staffId: {
          not: null,
        },
        ...(excludeVisitIds?.length ? { id: { notIn: excludeVisitIds } } : {}),
        // ClinicServicePrescription: { some: {} },
      },
      orderBy: { createdAt: SortOrder.DESC },
      select: {
        id: true,
        createdAt: true,
      },
    });
  }

  async updateComplainStatus(platformId: number, visitId: number, data: UpdateVisitComplainStatusParam) {
    const { complainStatus } = data;

    return this.txHost.tx.clinicServiceVisit.update({
      where: {
        platformId,
        id: visitId,
      },
      data: {
        isComplain: complainStatus,
      },
    });
  }

  async findVisitCountByCustomerIds(platformId: number, customerIds: number[]) {
    return this.prismaReplicaService.clinicServiceVisit.groupBy({
      by: ['customerId'],
      where: {
        platformId,
        customerId: { in: customerIds },
        isActive: true,
      },
      _count: {
        id: true,
      },
    });
  }

  async updateIsCheckupFormFilled(platformId: number, id: number, isFormFilled: boolean) {
    return this.prismaService.clinicServiceVisit.update({
      where: {
        platformId,
        id,
      },
      data: {
        isCheckupFormFilled: isFormFilled,
      },
    });
  }

  async updateIsCheckupFormFilledV2(platformId: number, id: number, isFormFilled: boolean) {
    return this.prismaService.clinicServiceVisit.update({
      where: {
        platformId,
        id,
      },
      data: {
        isCheckupFormFilledV2: isFormFilled,
      },
    });
  }

  async updateIsInformationFormFilled(platformId: number, id: number, isFormFilled: boolean) {
    return this.prismaService.clinicServiceVisit.update({
      where: {
        platformId,
        id,
      },
      data: {
        isInformationFormFilled: isFormFilled,
      },
    });
  }

  async updateIsInformationFormFilledV2(platformId: number, id: number, isFormFilled: boolean) {
    return this.prismaService.clinicServiceVisit.update({
      where: {
        platformId,
        id,
      },
      data: {
        isInformationFormFilledV2: isFormFilled,
      },
    });
  }

  async updateStaff(platformId: number, id: number, { staffId, staffName, staffLegalName }: { staffId: number; staffName: string; staffLegalName: string }) {
    return this.prismaService.$transaction([
      this.prismaService.clinicServiceVisit.update({
        where: {
          platformId,
          id,
        },
        data: {
          staffId,
          staffName,
          staffLegalName,
        },
      }),
      this.prismaService.clinicServiceVisitSummary.updateMany({
        where: {
          visitId: id,
        },
        data: {
          doctorId: staffId,
          doctorName: staffName,
        },
      }),
    ]);
  }

  async countVisitsWithStaff(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisit.count({
      where: {
        platformId,
        customerId,
        staffId: { not: null },
      },
    });
  }

  async countVisitsByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisit.count({
      where: {
        platformId,
        customerId,
        isActive: true,
      },
    });
  }

  async getListStaffVisit(platformId: number, visitId: number) {
    const result = await this.prismaService.kysely
      .selectFrom('clinicServiceVisits as visits')
      .leftJoin('clinicServiceCategories as branch', 'branch.id', 'visits.branchId')
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('clinicServiceServiceUsages as serviceUsages')
            .leftJoin('clinicServiceServiceWallets as wallet', 'wallet.id', 'serviceUsages.productId')
            .select([
              'serviceUsages.createdById as staffId',
              'serviceUsages.createdByName as staffName',
              sql<string>`string_agg(wallet.product_name, ', ')`.as('serviceUsage'),
            ])
            .where(sql<string>`CAST(service_usages.status AS TEXT)`, '=', ServiceUsage.DONE)
            .whereRef('serviceUsages.visitId', '=', 'visits.id')
            .groupBy(['serviceUsages.createdById', 'serviceUsages.createdByName']),
        ).$notNull().as('nurses'),
        //   sql<string>`CASE
        //   WHEN visits.staff_id IS NOT NULL AND visits.staff_name IS NOT NULL
        //   THEN json_build_object('staffId', visits.staff_id, 'staffName', visits.staff_name)
        //   ELSE NULL
        // END`.as('doctor'),
        jsonArrayFrom(
          eb.selectFrom('orderServiceOrders as orders')
            .select([
              'orders.cashierId as staffId',
              'orders.cashierName as staffName',
            ])
            .whereRef('orders.visitId', '=', 'visits.id')
            .groupBy(['orders.cashierId', 'orders.cashierName']),
        ).$notNull().as('pharmacists'),
        'branch.id as branchId',
        'branch.name as branchName',
        'branch.color as branchColor',
        'branch.metadata as branchMetadata',
      ])
      .where('visits.platformId', '=', platformId)
      .where('visits.id', '=', visitId)
      .selectAll('visits')
      .executeTakeFirst();

    return {
      ...result,
      doctor: result?.staffId ? { staffId: result.staffId, staffName: result.staffName } : null,
    };
  }

  async getVisitDataByPin(pin: string) {
    return this.prismaService.clinicServiceVisit.findFirst({
      where: { pin },
      orderBy: { createdAt: SortOrder.DESC },
    });
  }

  async findLatestVisitByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisit.findFirst({
      where: { platformId, customerId },
      orderBy: { id: SortOrder.DESC },
    });
  }

  async findLatestActiveVisitByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisit.findFirst({
      where: {
        platformId,
        customerId,
        visitMovements: {
          some: {
            isActive: true,
          },
        },
      },
      orderBy: { id: SortOrder.DESC },
    });
  }

  async getListVisitsByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisit.findMany({
      include: {
        visitMovements: true,
      },
      where: { platformId, customerId },
      orderBy: { id: SortOrder.DESC },
    });
  }

  async getListVisitsByCustomerIdSearchStaffName(
    platformId: number,
    customerId: number,
    filter: { titleName: string, searchStaffName?: string, titleIds: number[], branchId?: number },
  ) {
    const {
      titleName, searchStaffName, titleIds, branchId,
    } = filter;

    // Xây dựng điều kiện tìm kiếm dựa trên titleName
    let searchCondition: Prisma.ClinicServiceVisitWhereInput = {};

    if (titleName !== MOBILE_USERS_TITLE_NAME.NURSE) {
      // Nếu là doctor
      if (searchStaffName) {
        // Nếu có searchStaffName, tìm theo staffName chứa searchStaffName
        searchCondition = {
          staffName: { contains: searchStaffName, mode: 'insensitive' },
        };
      } else {
        // Nếu không có searchStaffName, chỉ lấy những visit có staffName không trống
        searchCondition = {
          NOT: { staffName: null },
          staffName: { not: '' },
        };
      }
    } else if (searchStaffName) {
      // Nếu là nurse và có searchStaffName
      searchCondition = {
        clinicServiceServiceUsage: {
          some: {
            createdByName: { contains: searchStaffName, mode: 'insensitive' },
            status: ServiceUsage.DONE,
            isActive: true,
            quantity: {
              gte: 1, // Phải có ít nhất 1 dịch vụ đã xong
            },
            ...(!!titleIds?.length && {
              createdByTitleId: {
                in: titleIds,
              },
            }),
          },
        },
      };
    }

    return this.prismaService.clinicServiceVisit.findMany({
      where: {
        platformId,
        customerId,
        isActive: true,
        ...searchCondition,
      },
      include: {
        ...(titleName === MOBILE_USERS_TITLE_NAME.NURSE && {
          clinicServiceServiceUsage: {
            select: {
              createdById: true,
              createdByName: true,
              createdByTitleId: true,
            },
            where: {
              ...(!!titleIds?.length && {
                createdByTitleId: {
                  in: titleIds,
                },
              }),
              ...(!!searchStaffName && {
                createdByName: {
                  contains: searchStaffName,
                  mode: 'insensitive',
                },
              }),
            },
          },
        }),
        visitMovements: {
          select: {
            queue: {
              select: {
                branchId: true,
              },
            },
          },
          where: {
            ...(!!branchId && {
              queue: {
                branchId,
              },
            }),
          },
          orderBy: {
            createdAt: SortOrder.ASC,
          },
        },
      },
      orderBy: { id: SortOrder.DESC },
    });
  }

  async getListVisitIdHistoryByCustomerId(platformId: number, customerId: number) {
    const visits = await this.prismaService.clinicServiceVisit.findMany({
      where: { platformId, customerId },
      select: { id: true },
    });

    return visits.map((visit) => visit.id);
  }

  async createVisitMovementHistory(data: Prisma.ClinicServiceVisitMovementHistoryUncheckedCreateInput) {
    return this.txHost.tx.clinicServiceVisitMovementHistory.create({
      data,
    });
  }

  async getVisitsAfterDate(
    platformId: number,
    customerId: number,
    date: Date,
  ) {
    const visits = await this.prismaService.clinicServiceVisit.findMany({
      where: {
        platformId,
        customerId,
        createdAt: {
          gte: date,
        },
        isActive: true,
      },
      orderBy: {
        createdAt: SortOrder.ASC,
      },
      select: {
        id: true,
        customerId: true,
        customerName: true,
        createdAt: true,
      },
    });

    return visits;
  }

  async findDistinctVisitDatesByIds(customerId: number, productIds: number[]) {
    const today = moment().tz(TIMEZONE_VN).startOf('days').toDate();

    return this.prismaReplicaService.kysely
      .with('paymentData', (qb) =>
        qb.selectFrom('orderServiceOrders as oso')
          .innerJoin('orderServiceItems as osi', 'oso.id', 'osi.orderId')
          .innerJoin(
            (eb) => eb
              .selectFrom('orderServicePayments')
              .distinctOn(['orderId'])
              .select(['id', 'orderId', 'createdAt'])
              .orderBy('orderId')
              .orderBy('createdAt', 'desc')
              .as('osp'),
            (join) => join
              .onRef('osp.orderId', '=', 'oso.id'),
          )
          .innerJoin(
            'clinicServicePrescriptions as csp',
            (join) =>
              join
                .onRef('csp.code', '=', 'oso.referenceCode')
                .on('csp.isActive', '=', true),
          )
          .innerJoin(
            'clinicServicePrescriptionItems as cspi',
            (join) =>
              join
                .onRef('cspi.prescriptionId', '=', 'csp.id')
                .onRef('cspi.productId', '=', 'osi.productId')
                .on('cspi.isActive', '=', true),
          )
          .where('oso.customerId', '=', customerId)
          .where('oso.referenceCode', 'is not', null)
          .where('osi.productId', 'in', productIds)
          .select(() => {
            const paymentDate = sql<Date>`DATE(osp.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('paymentDate');

            const dosageSum = sql`
          COALESCE(NULLIF(cspi.morning_dosage, '')::float, 0) +
          COALESCE(NULLIF(cspi.noon_dosage, '')::float, 0) +
          COALESCE(NULLIF(cspi.afternoon_dosage, '')::float, 0) +
          COALESCE(NULLIF(cspi.evening_dosage, '')::float, 0)
        `;

            const calculatedQuantity = sql`
          FLOOR(SUM(
            CASE
              WHEN (${dosageSum}) = 0 OR cspi.usage_days_per_period = 0 THEN osi.quantity
              ELSE osi.quantity * 7.0 / ((${dosageSum}) * COALESCE(cspi.usage_days_per_period, 1))
            END
          ))
        `.as('totalCalculatedQuantity');

            return [paymentDate, calculatedQuantity];
          })
          .select(['osi.productId'])
          .groupBy([
            sql<Date>`DATE(osp.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
            'osi.productId',
          ]))
      .with('rankedData', (qb) => qb.selectFrom('paymentData')
        .select((eb) => [
          'paymentDate',
          'totalCalculatedQuantity',
          eb.fn.agg<number>('row_number').over((ob) => ob.partitionBy('paymentDate').orderBy('totalCalculatedQuantity', 'desc')).as('rn'),
        ]))
      .with('paymentWithNext', (qb) =>
        qb.selectFrom('rankedData')
          .select((eb) => [
            'paymentDate',
            'totalCalculatedQuantity',
            eb.fn.agg<string>('lead', ['paymentDate']).over((ob) => ob.orderBy('paymentDate', 'asc')).as('nextPaymentDate'),
            sql<Date>`payment_date + (total_calculated_quantity + ${sql.lit(COMMON_CONSTANT.TOTAL_DOSE_EXPIRY_DAYS)})::integer`.as('expiryDate'),
          ])
          .where('rn', '=', 1))
      .with('filteredCutoff', (qb) =>
        qb.selectFrom('paymentWithNext')
          .select(({ fn }) => [
            fn.max('paymentDate').as('cutoffDate'),
          ])
          .where(() =>
            sql`("next_payment_date" IS NOT NULL AND "expiry_date" < "next_payment_date") OR 
            ("next_payment_date" IS NULL AND "expiry_date" < ${today})`))
      .selectFrom('paymentWithNext as p')
      .leftJoin('filteredCutoff as f', (join) => join.onRef('f.cutoffDate', '<', 'p.paymentDate'))
      .select(['paymentDate', 'totalCalculatedQuantity'])
      .where((eb) =>
        eb.or([
          eb('f.cutoffDate', 'is not', null).and(eb.exists(
            eb.selectFrom('filteredCutoff').where('cutoffDate', 'is not', null),
          )),
          eb.not(eb.exists(
            eb.selectFrom('filteredCutoff').where('cutoffDate', 'is not', null),
          )),
        ]))
      .orderBy('paymentDate', 'desc')
      .execute();
  }

  async getVisitSummary(visitIds: number[]) {
    const result = await this.prismaService.kysely
      .selectFrom('clinicServiceVisits as visits')
      .select([
        'visits.id',
        'visits.staffName',
        'visits.createdAt',
        'visits.testComment',
        'visits.customerPeelInteractionTime',
        sql<{
          id: number;
          url: string;
          createdAt: Date;
        }[]>`
          (
            SELECT json_agg(
              json_build_object(
                'id', image.id,
                'url', image.url,
                'createdAt', image.created_at
              )
            )
            FROM clinic_service_test_images image
            WHERE image.visit_id = visits.id
            AND image.is_active = true
          )
          `.as('testImages'),
      ])
      .where('visits.id', 'in', visitIds)
      .orderBy('visits.id', 'desc')
      .execute();

    return result;
  }

  async updateTestComment(platformId: number, visitId: number, comment: string) {
    return this.prismaService.clinicServiceVisit.update({
      where: { platformId, id: visitId },
      data: { testComment: comment },
    });
  }

  async updateCheckupFormFileUrl(platformId: number, id: number, url: string) {
    return this.prismaService.clinicServiceVisit.update({
      where: { platformId, id },
      data: { checkupFormFileUrl: url },
    });
  }

  async updateIsInformationFormFilledByPharmacist(platformId: number, visitId: number, isInformationFormFilledByPharmacist: boolean) {
    return this.prismaService.clinicServiceVisit.update({
      where: { platformId, id: visitId },
      data: { isInformationFormFilledByPharmacist },
    });
  }

  async findByPlatformIdAndId(platformId: number, visitId: number) {
    return this.prismaService.clinicServiceVisit.findFirst({
      where: {
        platformId,
        id: visitId,
      },
    });
  }

  async getLatestVisitByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisit.findFirst({
      where: {
        platformId,
        customerId,
      },
      orderBy: { createdAt: SortOrder.DESC },
      select: {
        id: true,
        createdAt: true,
      },
    });
  }

  async findCheckupCountByCustomerIds(platformId: number, customerIds: number[]) {
    return this.prismaReplicaService.clinicServiceVisit.groupBy({
      by: ['customerId'],
      where: {
        platformId,
        customerId: { in: customerIds },
        isActive: true,
        staffId: { not: null },
      },
      _count: {
        id: true,
      },
    });
  }
}
