import { SortOrder } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { sql } from 'kysely';
import { jsonObjectFrom } from 'kysely/helpers/postgres';
import { VisitEventPayload } from './dto/event.dto';

export type QueryFilterParams = {
  search?: string;
  branchIds?: number[];
  serviceTypeCondition: {
    hasDoctor: boolean;
    hasNurse: boolean;
    hasDoctorAndNurse: boolean;
    includedEmpty: boolean;
  }
  doctorCondition: {
    includedEmpty: boolean;
    doctorIds: number[];
  }
  nurseCondition: {
    includedEmpty: boolean;
    nurseIds: number[];
  }
  clinicalProgressCondition: {
    includedEmpty: boolean;
    clinicalProgresses: string[];
  }
  clinicalStageCondition: {
    includedEmpty: boolean;
    clinicalStages: string[];
  }
  arrivalCondition: {
    dateFrom?: Date;
    dateTo?: Date;
    minTime?: string;
    maxTime?: string;
  }
  cashierCondition: {
    includedEmpty: boolean;
    cashierStaffIds: number[];
  }
  staffAssignmentCondition: {
    includedEmpty: boolean;
    staffAssignmentIds: number[];
  },
  servedPharmacistStaffCondition: {
    includedEmpty: boolean;
    servedPharmacistStaffIds: number[];
  },
};

export type FilterVisitsRepository = QueryFilterParams & {
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortDirection?: string;
};

@Injectable()
export class ListVisitsRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReportService,
  ) { }

  private selectBranchInfo(eb: any) {
    return jsonObjectFrom(
      eb.selectFrom('clinicServiceCategories as branches')
        .whereRef('branches.id', '=', 'csv.branchId')
        .select([
          'branches.id',
          'branches.name',
          'branches.color',
        ]),
    ).as('branch');
  }

  async findVisits(filter: FilterVisitsRepository) {
    const {
      limit,
      offset,
      sortBy,
      sortDirection = SortOrder.ASC,
      ...restFilter
    } = filter;

    let query = this.queryFilter(restFilter);

    query = query
      .select([
        'csv.visitId as id',
        'csv.createdAt',
        'csv.customerId',
        'csv.customerName',
        'csv.doctorId',
        'csv.doctorName',
        'csv.visitCount as visitCount',
        'csv.nurses',
        'csv.clinicalProgresses',
        'csv.clinicalStages',
        'csv.prescriptionItems',
      ])
      .select(({ eb }) => [this.selectBranchInfo(eb)])
      .limit(limit)
      .offset(offset);

    switch (sortBy) {
      case 'arrivalDate':
        query = query.orderBy(
          'csv.createdAt',
          sortDirection as SortOrder,
        );
        break;
      case 'customerName':
        query = query.orderBy('csv.customerName', sortDirection as SortOrder);
        break;
      case 'branchName':
        query = query.orderBy('csv.branchName', sortDirection as SortOrder);
        break;
      case 'visitCount':
        query = query.orderBy('csv.visitCount', sortDirection as SortOrder);
        break;
      default:
        query = query.orderBy('csv.createdAt', SortOrder.DESC);
    }

    const visits = query.execute();
    return visits;
  }

  async countVisits(filter: FilterVisitsRepository) {
    const query = this.queryFilter(filter);
    return query
      .select(sql<number>`count(*)`.as('count'))
      .executeTakeFirst()
      .then((result) => Number(result?.count || 0));
  }

  async exportVisits(filter: QueryFilterParams, limit: number, offset: number) {
    let query = this.queryFilter(filter);

    query = query
      .select([
        'csv.visitId as id',
        'csv.createdAt',
        'csv.customerId',
        'csv.customerName',
        'csv.doctorName',
        'csv.cashierName',
        'csv.visitCount as visitCount',
        'csv.nurses',
        'csv.clinicalProgresses',
        'csv.clinicalStages',
        'csv.prescriptionItems',
        'csv.staffAssignments',
      ])
      .select(({ eb }) => [this.selectBranchInfo(eb)])
      .orderBy('csv.createdAt', SortOrder.DESC)
      .limit(limit)
      .offset(offset);

    const visits = query.execute();
    return visits;
  }

  async findStaffTitles(platformId: number) {
    const query = await this.prismaReplicaService.clinicServiceCategory.findMany({
      where: {
        platformId,
        categoryType: CategoryType.title,
      },
    });

    return query;
  }

  async findPrescriptionHistoriesByVisitId(platformId: number, visitId: number) {
    const query = await this.prismaReplicaService.clinicServicePrescriptionHistory.findMany({
      select: {
        action: true,
        actionDetail: true,
        createdAt: true,
      },
      where: {
        platformId,
        visitId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return query;
  }

  async findVisitMovementHistoriesByVisitId(platformId: number, visitId: number) {
    const query = await this.prismaReplicaService.clinicServiceVisitMovementHistory.findMany({
      select: {
        action: true,
        actionDetail: true,
        createdAt: true,
      },
      where: {
        platformId,
        visitId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return query;
  }

  async findVisitById(platformId: number, visitId: number) {
    const query = await this.prismaReplicaService.clinicServiceVisit.findFirst({
      where: {
        platformId,
        id: visitId,
        ...allRecordsCondition,
      },
    });

    return query;
  }

  queryFilter(filter: QueryFilterParams) {
    const {
      search,
      branchIds,
      doctorCondition,
      nurseCondition,
      clinicalProgressCondition,
      clinicalStageCondition,
      arrivalCondition,
      cashierCondition,
      staffAssignmentCondition,
      servedPharmacistStaffCondition,
      serviceTypeCondition,
    } = filter;

    let query = this.prismaReplicaService.kysely
      .selectFrom('clinicServiceVisitSummary as csv')
      .where('csv.isActive', '=', true)
      .$if(!!search, (eb) => eb.where((subEb) =>
        subEb.or([
          subEb('csv.customerId', '=', parseInt(search, 10)),
          subEb('csv.customerName', 'ilike', `%${search}%`),
          subEb('csv.customerPhone', 'ilike', `%${search}%`),
        ])));

    if (branchIds && branchIds?.length > 0) {
      query = query.where('csv.branchId', 'in', branchIds);
    }

    if (doctorCondition.includedEmpty || doctorCondition.doctorIds?.length > 0) {
      query = query.where((eb) =>
        eb.or([
          ...(doctorCondition.includedEmpty ? [eb('csv.doctorId', 'is', null)] : []),
          ...(doctorCondition.doctorIds?.length > 0 ? [eb('csv.doctorId', 'in', doctorCondition.doctorIds)] : []),
        ]));
    }

    if (!(serviceTypeCondition.hasDoctorAndNurse && serviceTypeCondition.includedEmpty && serviceTypeCondition.hasDoctor && serviceTypeCondition.hasNurse)) {
      if (serviceTypeCondition.hasDoctorAndNurse || serviceTypeCondition.hasDoctor || serviceTypeCondition.hasNurse || serviceTypeCondition.includedEmpty) {
        const {
          hasDoctorAndNurse, hasDoctor, hasNurse, includedEmpty,
        } = serviceTypeCondition;
        query = query.where((eb) => {
          const existsNurse = eb.and([
            eb('csv.nurses', '!=', sql`'[]'::jsonb`),
            eb('csv.nurses', 'is not', null),
          ]);

          const notExistsNurse = eb.or([
            eb('csv.nurses', '=', sql`'[]'::jsonb`),
            eb('csv.nurses', 'is', null),
          ]);

          // Một vài trường hợp rút gọn
          if (hasDoctorAndNurse && hasDoctor && !hasNurse && !includedEmpty) {
            return eb('csv.doctorId', 'is not', null);
          }
          if (hasDoctorAndNurse && !hasDoctor && hasNurse && !includedEmpty) {
            return existsNurse;
          }
          if (!hasDoctorAndNurse && hasDoctor && !hasNurse && includedEmpty) {
            return notExistsNurse;
          }
          if (!hasDoctorAndNurse && !hasDoctor && hasNurse && includedEmpty) {
            return eb('csv.doctorId', 'is', null);
          }
          if (hasDoctorAndNurse && hasDoctor && hasNurse && !includedEmpty) {
            return eb.not(eb.and([
              eb('csv.doctorId', 'is', null),
              notExistsNurse,
            ]));
          }
          if (hasDoctorAndNurse && hasDoctor && !hasNurse && includedEmpty) {
            return eb.not(eb.and([
              eb('csv.doctorId', 'is', null),
              existsNurse,
            ]));
          }
          if (hasDoctorAndNurse && !hasDoctor && hasNurse && includedEmpty) {
            return eb.not(eb.and([
              eb('csv.doctorId', 'is not', null),
              notExistsNurse,
            ]));
          }
          if (hasDoctorAndNurse && !hasDoctor && !hasNurse && includedEmpty) {
            return eb.or([
              eb.and([
                eb('csv.doctorId', 'is not', null),
                existsNurse,
              ]),
              eb.and([
                eb('csv.doctorId', 'is', null),
                notExistsNurse,
              ]),
            ]);
          }
          if (hasDoctorAndNurse && !hasDoctor && !hasNurse && !includedEmpty) {
            return eb.and([
              eb('csv.doctorId', 'is not', null),
              existsNurse,
            ]);
          }
          if (!hasDoctorAndNurse && hasDoctor && hasNurse && includedEmpty) {
            return eb.not(eb.and([
              eb('csv.doctorId', 'is not', null),
              existsNurse,
            ]));
          }
          if (!hasDoctorAndNurse && hasDoctor && hasNurse && !includedEmpty) {
            return eb.or([
              eb.and([
                eb('csv.doctorId', 'is', null),
                existsNurse,
              ]),
              eb.and([
                eb('csv.doctorId', 'is not', null),
                notExistsNurse,
              ]),
            ]);
          }
          if (!hasDoctorAndNurse && hasDoctor && !hasNurse && !includedEmpty) {
            return eb.and([
              eb('csv.doctorId', 'is not', null),
              notExistsNurse,
            ]);
          }
          if (!hasDoctorAndNurse && !hasDoctor && hasNurse && !includedEmpty) {
            return eb.and([
              eb('csv.doctorId', 'is', null),
              existsNurse,
            ]);
          }
          if (!hasDoctorAndNurse && !hasDoctor && !hasNurse && includedEmpty) {
            return eb.and([
              eb('csv.doctorId', 'is', null),
              notExistsNurse,
            ]);
          }
        });
      }
    }

    if (nurseCondition.includedEmpty || nurseCondition.nurseIds?.length > 0) {
      query = query.where((eb) =>
        eb.or([
          ...(nurseCondition.includedEmpty
            ? [
              eb.or([
                eb('csv.nurses', 'is', null),
                eb('csv.nurses', '=', sql`'[]'::jsonb`),
              ]),
            ]
            : []),
          ...(nurseCondition.nurseIds?.length > 0
            ? [
              eb.exists(
                sql`(SELECT 1
                FROM jsonb_array_elements(csv.nurses) AS elem
                WHERE (elem->>'id')::int IN (${sql.join(nurseCondition.nurseIds)}))`,
              ),
            ]
            : []),
        ]));
    }

    if (
      (clinicalProgressCondition.clinicalProgresses && clinicalProgressCondition.clinicalProgresses?.length > 0)
      || clinicalProgressCondition.includedEmpty
    ) {
      query = query.where((eb) =>
        eb.or([
          ...(clinicalProgressCondition.clinicalProgresses?.length > 0 ?
            [
              eb('csv.clinicalProgresses', '&&', sql<string[]>`array[${sql.join(clinicalProgressCondition.clinicalProgresses)}]`),
            ] : []),
          ...(clinicalProgressCondition.includedEmpty ? [
            eb.or([
              eb('csv.clinicalProgresses', 'is', null),
              eb('csv.clinicalProgresses', '=', sql<string[]>`'{}'::text[]`),
            ]),
          ] : []),
        ]));
    }

    if (
      (clinicalStageCondition.clinicalStages && clinicalStageCondition.clinicalStages?.length > 0)
      || clinicalStageCondition.includedEmpty
    ) {
      query = query.where((eb) =>
        eb.or([
          ...(clinicalStageCondition.clinicalStages?.length > 0 ?
            [
              eb('csv.clinicalStages', '&&', sql<string[]>`array[${sql.join(clinicalStageCondition.clinicalStages)}]`),
            ] : []),
          ...(clinicalStageCondition.includedEmpty ? [
            eb.or([
              eb('csv.clinicalStages', 'is', null),
              eb('csv.clinicalStages', '=', sql<string[]>`'{}'::text[]`),
            ]),
          ] : []),
        ]));
    }

    if (
      (staffAssignmentCondition.staffAssignmentIds && staffAssignmentCondition.staffAssignmentIds?.length > 0)
      || staffAssignmentCondition.includedEmpty
    ) {
      query = query.where((eb) =>
        eb.or([
          ...(staffAssignmentCondition.staffAssignmentIds?.length > 0
            ? [
              eb.exists(
                sql`(SELECT 1
                FROM jsonb_array_elements(csv.staff_assignments) AS elem
                WHERE (elem->>'id')::int IN (${sql.join(staffAssignmentCondition.staffAssignmentIds)}))`,
              ),
              // eb(sql<number>`csv.staff_assignments->>'id'`, 'in', staffAssignmentCondition.staffAssignmentIds),
            ]
            : []),
          ...(staffAssignmentCondition.includedEmpty
            ? [
              eb.or([
                eb('csv.staffAssignments', 'is', null),
                eb('csv.staffAssignments', '=', sql`'[]'::jsonb`),
              ]),
            ]
            : []),
        ]));
    }

    if (cashierCondition.includedEmpty || cashierCondition.cashierStaffIds?.length > 0) {
      query = query.where((eb) =>
        eb.or([
          ...(cashierCondition.cashierStaffIds?.length > 0 ? [eb('csv.cashierId', 'in', cashierCondition.cashierStaffIds)] : []),
          ...(cashierCondition.includedEmpty ? [eb('csv.cashierName', 'is', null)] : []),
        ]));
    }

    if (
      (servedPharmacistStaffCondition.servedPharmacistStaffIds && servedPharmacistStaffCondition.servedPharmacistStaffIds?.length > 0)
      || servedPharmacistStaffCondition.includedEmpty
    ) {
      query = query.where((eb) =>
        eb.or([
          ...(servedPharmacistStaffCondition.servedPharmacistStaffIds?.length > 0
            ? [
              eb.exists(
                eb.selectFrom('clinicServiceVisitMovements as vm')
                  .innerJoin('authServiceUsers as users', 'users.id', 'vm.servedStaffId')
                  .innerJoin('authServicesUsersCategories as userCategories', 'userCategories.userId', 'users.id')
                  .innerJoin('authServiceCategories as staffCategories', (join) =>
                    join
                      .onRef('staffCategories.id', '=', 'userCategories.categoryId')
                      .on((onEb) =>
                        onEb.or([
                          onEb('staffCategories.name', 'like', '%Dược sĩ%'),
                          onEb('staffCategories.name', 'like', '%dược sĩ%'),
                        ])))
                  .whereRef('vm.visitId', '=', 'csv.visitId')
                  .where('vm.isHidden', '=', false)
                  .where('vm.isActive', 'in', [true, false])
                  .where('vm.servedStaffId', 'in', servedPharmacistStaffCondition.servedPharmacistStaffIds),
              ),
            ]
            : []),
          ...(servedPharmacistStaffCondition.includedEmpty
            ? [
              eb.not(
                eb.exists(
                  eb.selectFrom('clinicServiceVisitMovements as vm')
                    .innerJoin('authServiceUsers as users', 'users.id', 'vm.servedStaffId')
                    .innerJoin('authServicesUsersCategories as userCategories', 'userCategories.userId', 'users.id')
                    .innerJoin('authServiceCategories as staffCategories', (join) =>
                      join
                        .onRef('staffCategories.id', '=', 'userCategories.categoryId')
                        .on((onEb) =>
                          onEb.or([
                            onEb('staffCategories.name', 'like', '%Dược sĩ%'),
                            onEb('staffCategories.name', 'like', '%dược sĩ%'),
                          ])))
                    .whereRef('vm.visitId', '=', 'csv.visitId')
                    .where('vm.isHidden', '=', false)
                    .where('vm.isActive', 'in', [true, false]),
                ),
              ),
            ]
            : []),
        ]));
    }

    if (arrivalCondition.minTime || arrivalCondition.maxTime) {
      if (arrivalCondition.minTime) {
        query = query.where(
          sql<string>`to_char((csv.created_at AT TIME ZONE 'UTC' AT TIME ZONE ${TIMEZONE_VN}), 'HH24:MI')`,
          '>=',
          arrivalCondition.minTime,
        );
      }

      if (arrivalCondition.maxTime) {
        query = query.where(
          sql<string>`to_char((csv.created_at AT TIME ZONE 'UTC' AT TIME ZONE ${TIMEZONE_VN}), 'HH24:MI')`,
          '<=',
          arrivalCondition.maxTime,
        );
      }
    }

    if (arrivalCondition.dateFrom && arrivalCondition.dateTo) {
      query = query
        .where('csv.createdAt', '>=', arrivalCondition.dateFrom)
        .where('csv.createdAt', '<=', arrivalCondition.dateTo);
    }

    return query;
  }

  async createOrUpdate(data: VisitEventPayload['data']) {
    return this.prismaService.clinicServiceVisitSummary.upsert({
      create: {
        ...data,
      },
      update: {
        ...data,
      },
      where: {
        visitId: data.visitId,
      },
    });
  }
}
