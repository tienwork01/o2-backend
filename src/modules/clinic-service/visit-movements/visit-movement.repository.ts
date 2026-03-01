import moment from 'moment';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { AppointmentStatus, Prisma, VisitMovementStatus } from '@prisma/client';
import { COMMON_CONSTANT, SortOrder } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { allRecordsCondition } from '@n-utils';
import { sql } from 'kysely';
import { AssignStaffParams } from '../coordinations/dto/assign-staff.dto';
import { FilterCoordinationParams } from '../coordinations/dto/filter-coordination.dto';
import { UpdateStaffVisitMovementParams } from '../visits/dto/update-staff-visit-movement.dto';

type UpdateStatusVisit = {
  status: VisitMovementStatus,
  servedStaffId?: number,
  servedStaffName?: string,
  servedStaffPhone?: string,
  servedStaffTitleId?: number,
  assignedStaffAt?: Date,
  start?: Date,
  end?: Date,
};

@Injectable()
export class VisitMovementRepository {
  constructor(private readonly prismaService: PrismaService) { }

  private queryFilter(platformId: number, filter: FilterCoordinationParams) {
    const {
      assignedStaff, queueIds, queueTypeIds, branchId, arrivalStatuses, search, isHidden,
    } = filter;

    let assignedStaffFilter = {};
    if (assignedStaff && assignedStaff.includes(true) && !assignedStaff.includes(false)) {
      assignedStaffFilter = {
        servedStaffId: {
          not: null,
        },
      };
    } else if (assignedStaff && assignedStaff.includes(false) && !assignedStaff.includes(true)) {
      assignedStaffFilter = {
        servedStaffId: null,
      };
    }

    return this.prismaService.clinicServiceVisitMovement.findMany({
      select: {
        id: true,
        queueId: true,
        visitId: true,
        servedStaffId: true,
        servedStaffName: true,
        servedStaffPhone: true,
        servedStaffTitleId: true,
        isPrinted: true,
        status: true,
        createdAt: true,
        visit: {
          select: {
            id: true,
            index: true,
            customerId: true,
            customerName: true,
            customerPhone: true,
            referenceCode: true,
            appointmentStatus: true,
            appointmentNote: true,
            checkupCount: true,
            pin: true,
            createdAt: true,
            productService: {
              where: { isActive: true },
              select: {
                id: true,
                name: true,
              },
            },
            requestedStaffs: {
              where: { isActive: true, platformId },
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
            isInformationFormFilledByPharmacist: true,
          },
        },
        queue: true,
      },
      where: {
        platformId,
        isActive: true,
        queue: {
          branchId,
        },
        ...(isHidden !== undefined ? {
          isHidden,
        } : {
          isHidden: false,
        }),
        ...(arrivalStatuses && {
          status: { in: arrivalStatuses },
        }),
        ...(search && {
          visit: {
            OR: [
              {
                customerName: { contains: search, mode: 'insensitive' },
              },
              {
                customerPhone: { contains: search, mode: 'insensitive' },
              },
              ...(!Number.isNaN(Number(search)) && Number(search) <= COMMON_CONSTANT.MAX_INT32 ? [{ customerId: { equals: Number(search) } }] : []),
            ],
          },
        }),
        ...assignedStaffFilter,
        ...(queueIds && queueIds.length && {
          queueId: {
            in: queueIds,
          },
        }),
        ...(queueTypeIds && queueTypeIds.length && {
          queue: {
            is: {
              typeId: {
                in: queueTypeIds,
              },
            },
          },
        }),
      },
      orderBy: {
        createdAt: SortOrder.ASC,
      },
    });
  }

  async assignStaff(platformId: number, id: number, assignStaffInfo: AssignStaffParams) {
    const { visitId, ...staffInfo } = assignStaffInfo;

    return this.prismaService.clinicServiceVisitMovement.update({
      data: {
        ...staffInfo,
        assignedStaffAt: new Date(),
      },
      where: {
        platformId,
        id,
        visitId,
        isActive: true,
        isHidden: false,
      },
      select: {
        id: true,
        visitId: true,
        servedStaffId: true,
        servedStaffName: true,
        servedStaffPhone: true,
        servedStaffTitleId: true,
        status: true,
        queue: {
          select: {
            id: true,
            branchId: true,
          },
        },
      },
    });
  }

  async getVisits(platformId: number, filter: FilterCoordinationParams) {
    return this.queryFilter(platformId, filter);
  }

  async getOne(platformId: number, id: number) {
    return this.prismaService.clinicServiceVisitMovement.findFirst({
      where: {
        platformId,
        id,
      },
      select: {
        id: true,
        queueId: true,
        visitId: true,
        status: true,
        visit: true,
        queue: true,
      },
    });
  }

  async getOneByVisitId(platformId: number, visitId: number) {
    return this.prismaService.clinicServiceVisitMovement.findFirst({
      where: {
        platformId,
        visitId,
        isActive: true,
      },
      select: {
        id: true,
        visitId: true,
        isActive: true,
        queueId: true,
        status: true,
        queue: {
          select: {
            id: true,
            name: true,
            branchId: true,
          },
        },
        visit: {
          select: {
            referenceCode: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async create(data: Prisma.ClinicServiceVisitMovementUncheckedCreateInput) {
    await this.prismaService.clinicServiceVisitMovement.updateMany({
      where: {
        platformId: data.platformId,
        visitId: data.visitId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    return this.prismaService.clinicServiceVisitMovement.create({
      data,
      select: {
        id: true,
        queueId: true,
        visitId: true,
        servedStaffId: true,
        servedStaffName: true,
        servedStaffPhone: true,
        servedStaffTitleId: true,
        isPrinted: true,
        status: true,
        createdAt: true,
        visit: {
          select: {
            id: true,
            index: true,
            checkupCount: true,
            customerId: true,
            customerName: true,
            customerPhone: true,
            referenceCode: true,
            appointmentStatus: true,
            appointmentNote: true,
            createdAt: true,
            productService: {
              select: {
                id: true,
                name: true,
              },
            },
            requestedStaffs: true,
          },
        },
        queue: true,
      },
    });
  }

  async toggle(platformId: number, id: number, isHidden: boolean) {
    return this.prismaService.clinicServiceVisitMovement.update({
      data: { isHidden },
      where: { platformId, id, isActive: true },
      select: {
        id: true,
        queueId: true,
        visitId: true,
        servedStaffId: true,
        servedStaffName: true,
        servedStaffPhone: true,
        servedStaffTitleId: true,
        status: true,
        isHidden: true,
        createdAt: true,
        visit: {
          select: {
            id: true,
            index: true,
            checkupCount: true,
            customerId: true,
            customerName: true,
            customerPhone: true,
            referenceCode: true,
            appointmentStatus: true,
            appointmentNote: true,
            createdAt: true,
            productService: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        queue: true,
      },
    });
  }

  async getByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisitMovement.findMany({
      where: {
        platformId,
        isActive: true,
        visit: {
          customerId,
        },
      },
    });
  }

  async updateStatus(platformId: number, id: number, data: UpdateStatusVisit) {
    return this.prismaService.clinicServiceVisitMovement.update({
      data,
      where: { platformId, id, isActive: true },
      include: { queue: true },
    });
  }

  async updateIsPrinted(platformId: number, id: number, isPrinted: boolean) {
    return this.prismaService.clinicServiceVisitMovement.update({
      data: {
        isPrinted,
      },
      where: { platformId, id, isActive: true },
      include: { queue: true },
    });
  }

  async getListVisitMovementsByVisitId(platformId: number, visitId: number) {
    const result = await this.prismaService.kysely.selectFrom('clinicServiceVisitMovements as visitMovements')
      .selectAll('visitMovements')
      .leftJoin('clinicServiceCategories as titles', 'titles.id', 'visitMovements.servedStaffTitleId')
      .leftJoin('clinicServiceQueues as queues', 'queues.id', 'visitMovements.queueId')
      .leftJoin('clinicServiceCategories as branch', 'branch.id', 'queues.branchId')
      .leftJoin('authServiceUsers as users', 'users.id', 'visitMovements.servedStaffId')
      .leftJoin('clinicServiceQueueTypes as queueTypes', 'queueTypes.id', 'queues.typeId')
      .select('queues.name as queueName')
      .select('titles.name as servedStaffTitle')
      .select('queueTypes.name as queueTypeName')
      .select('users.avatarUrl as servedStaffUrl')
      .select(['branch.id as branchId', 'branch.name as branchName', 'branch.color as branchColor', 'branch.metadata as branchMetadata'])
      .where('visitMovements.visitId', '=', visitId)
      .where('visitMovements.platformId', '=', platformId)
      // .where('visitMovements.status', 'in', [VisitMovementStatus.SERVED, VisitMovementStatus.SERVING])
      .where('visitMovements.isHidden', '=', false)
      .where('visitMovements.isActive', 'in', [true, false])
      .execute();

    return result;
  }

  async getListVisitMovementsByVisitIds(platformId: number, visitIds: number[]) {
    if (!visitIds.length) {
      return [];
    }

    const result = await this.prismaService.kysely.selectFrom('clinicServiceVisitMovements as visitMovements')
      .selectAll('visitMovements')
      .leftJoin('clinicServiceCategories as titles', 'titles.id', 'visitMovements.servedStaffTitleId')
      .leftJoin('clinicServiceQueues as queues', 'queues.id', 'visitMovements.queueId')
      .leftJoin('clinicServiceCategories as branch', 'branch.id', 'queues.branchId')
      .leftJoin('authServiceUsers as users', 'users.id', 'visitMovements.servedStaffId')
      .leftJoin('clinicServiceQueueTypes as queueTypes', 'queueTypes.id', 'queues.typeId')
      .where('visitMovements.visitId', 'in', visitIds)
      .where('visitMovements.platformId', '=', platformId)
      .where('visitMovements.isHidden', '=', false)
      .where('visitMovements.isActive', 'in', [true, false])
      .where((eb) => eb.exists(
        eb.selectFrom('authServicesUsersCategories as userCategories')
          .innerJoin('authServiceCategories as staffCategories', 'staffCategories.id', 'userCategories.categoryId')
          .whereRef('userCategories.userId', '=', 'users.id')
          .where((eb1) => eb1.or([
            eb1('staffCategories.name', 'ilike', '%dược sĩ%'),
            eb1('staffCategories.name', 'ilike', '%Dược sĩ%'),
          ])),
      ))
      .select('queues.name as queueName')
      .select('titles.name as servedStaffTitle')
      .select('queueTypes.name as queueTypeName')
      .select('users.avatarUrl as servedStaffUrl')
      .select(['branch.id as branchId', 'branch.name as branchName', 'branch.color as branchColor', 'branch.metadata as branchMetadata'])
      .execute();

    return result;
  }

  async getVisitMovement(platformId: number, id: number) {
    return this.prismaService.clinicServiceVisitMovement.findFirst({
      where: {
        platformId, id, ...allRecordsCondition,
      },
    });
  }

  async getVisitMovements(args: Prisma.ClinicServiceVisitMovementFindManyArgs) {
    return this.prismaService.clinicServiceVisitMovement.findMany(args);
  }

  async getCurrentVisitMovement(platformId: number, customerId: number) {
    return this.prismaService.clinicServiceVisitMovement.findFirst({
      where: {
        platformId,
        visit: {
          customerId,
        },
      },
      select: { visitId: true },
      orderBy: { createdAt: SortOrder.DESC },
    });
  }

  async updateStaffVisitMovement(platformId: number, id: number, data: UpdateStaffVisitMovementParams) {
    return this.prismaService.clinicServiceVisitMovement.update({
      where: {
        platformId,
        id,
      },
      data: {
        servedStaffId: data.servedStaffId ?? null,
        servedStaffName: data.servedStaffName ?? null,
        servedStaffPhone: data.servedStaffPhone ?? null,
        servedStaffTitleId: data.servedStaffTitleId ?? null,
      },
    });
  }

  async getTotalWaitingTimeByVisits(platformId: number, visitIds: number[]) {
    if (!visitIds.length) {
      return [];
    }

    const rows = await this.prismaService.$queryRaw<Array<{ visit_id: number; total_waiting_seconds: bigint | number }>>`
      WITH base AS (
        SELECT
          vm.visit_id,
          vm.created_at,
          q.branch_id
        FROM clinic_service_visit_movements vm
        LEFT JOIN clinic_service_queues q ON q.id = vm.queue_id
        WHERE vm.platform_id = ${platformId}
          AND vm.visit_id = ANY(${visitIds}::int[])
          AND vm.is_active IN (true, false)
      ),
      with_prev AS (
        SELECT
          visit_id,
          created_at,
          branch_id,
          CASE
            WHEN branch_id IS DISTINCT FROM LAG(branch_id) OVER (PARTITION BY visit_id ORDER BY created_at)
            THEN 1
            ELSE 0
          END AS change_flag
        FROM base
      ),
      segmented AS (
        SELECT
          visit_id,
          created_at,
          branch_id,
          SUM(change_flag) OVER (PARTITION BY visit_id ORDER BY created_at
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
          ) AS segment_id
        FROM with_prev
      ),
      last_segment AS (
        SELECT
          visit_id,
          branch_id,
          segment_id
        FROM (
          SELECT
            visit_id,
            branch_id,
            segment_id,
            ROW_NUMBER() OVER (PARTITION BY visit_id ORDER BY created_at DESC) AS rn
          FROM segmented
        ) t
        WHERE rn = 1
      )
      SELECT
        s.visit_id,
        COALESCE(
          CAST(
            EXTRACT(EPOCH FROM (MAX(s.created_at) - MIN(s.created_at)))
            AS INTEGER
          ),
          0
        ) AS total_waiting_seconds
      FROM segmented s
      JOIN last_segment l
        ON l.visit_id = s.visit_id
       AND l.segment_id = s.segment_id
      GROUP BY s.visit_id
    `;

    return rows.map((row) => ({
      visitId: row.visit_id,
      totalWaitingTimeMinutes: Math.floor(Number(row.total_waiting_seconds) / 60),
    }));
  }

  async getQueueMovementStats(visitMovementId: number) {
    const today = moment().tz(TIMEZONE_VN).clone().startOf('days')
      .toDate();
    const tomorrow = moment().tz(TIMEZONE_VN).add(1, 'days').clone()
      .startOf('days')
      .toDate();

    const result = await this.prismaService.kysely
      .with('ref', (qb) => qb
        .selectFrom('clinicServiceVisitMovements as r')
        .innerJoin('clinicServiceVisits as baseVisit', 'baseVisit.id', 'r.visitId')
        .select([
          'r.id as id',
          'r.visitId as visitId',
          'r.queueId as queueId',
          'r.createdAt as createdAt',
          'baseVisit.index as visitIndex',
        ])
        .where('r.id', '=', visitMovementId))
      .selectFrom('ref')
      .leftJoin('clinicServiceVisitMovements as m', (join) => join
        .onRef('m.queueId', '=', 'ref.queueId')
        .on('m.isActive', '=', true)
        .on('m.isHidden', '=', false)
        .on('m.id', '!=', visitMovementId)
        .on('m.createdAt', '>=', today)
        .on('m.createdAt', '<', tomorrow))
      .leftJoin('clinicServiceVisits as v', 'v.id', 'm.visitId')
      .select([
        sql<number>`COUNT(*) FILTER (
          WHERE (
            (CAST(v.appointment_status AS TEXT) <> ${AppointmentStatus.NO_APPOINTMENT})
            OR (m.created_at < ref.created_at)
          )
          AND DATE(m.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') = DATE(ref.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')
        )`
          .as('count'),
        sql<number>`COUNT(*) FILTER (
          WHERE (
            (CAST(v.appointment_status AS TEXT) <> ${AppointmentStatus.NO_APPOINTMENT})
            OR (m.created_at < ref.created_at)
          )
          AND v.is_information_form_filled_by_pharmacist
          AND DATE(m.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') = DATE(ref.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')
        )`
          .as('filledByPharmacistCount'),
        sql<number>`COUNT(*) FILTER (
          WHERE (
            (CAST(v.appointment_status AS TEXT) <> ${AppointmentStatus.NO_APPOINTMENT})
            OR (m.created_at < ref.created_at)
          )
          AND NOT v.is_information_form_filled_by_pharmacist
          AND DATE(m.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') = DATE(ref.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')
        )`
          .as('notFilledByPharmacistCount'),
      ])
      .select('ref.visitIndex as visitIndex')
      .groupBy('ref.visitIndex')
      .executeTakeFirst();

    return {
      count: Number(result?.count ?? 0),
      visitIndex: result?.visitIndex,
      filledByPharmacistCount: Number(result?.filledByPharmacistCount ?? 0),
      notFilledByPharmacistCount: Number(result?.notFilledByPharmacistCount ?? 0),
    };
  }
}
