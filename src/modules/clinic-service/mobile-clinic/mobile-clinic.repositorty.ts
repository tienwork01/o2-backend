import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { AppointmentStatus } from '@prisma/client';
import { FIELDS, SortOrder } from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import moment from 'moment-timezone';
import { sql } from 'kysely';
import { FilterMobileVisitsParams } from './dto/filter-mobile-visits.dto';

@Injectable()
export class MobileClinicRepository {
  constructor(private readonly prisma: PrismaService) { }

  async findVisitIdsByCustomerId(platformId: number, customerId: number) {
    return this.prisma.clinicServiceVisit.findMany({
      select: {
        id: true,
      },
      where: {
        platformId,
        customerId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findLastVisitIdByCustomerId(platformId: number, customerId: number) {
    return this.prisma.clinicServiceVisit.findFirst({
      select: {
        id: true,
      },
      where: {
        platformId,
        customerId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findVisitsByCustomerId(platformId: number, customerId: number, filter: FilterMobileVisitsParams) {
    const offset = (filter.page - 1) * filter.pageSize;
    const limit = filter.pageSize;

    return this.prisma.clinicServiceVisit.findMany({
      select: {
        id: true,
        createdAt: true,
        staffId: true,
        staffName: true,
        staffLegalName: true,
        checkupFormFileUrl: true,
        visitMovements: {
          where: {
            servedStaffTitle: {
              name: {
                contains: 'điều dưỡng',
                mode: 'insensitive',
              },
            },
          },
          select: {
            id: true,
            servedStaffId: true,
            servedStaffName: true,
          },
          orderBy: {
            createdAt: SortOrder.DESC,
          },
          take: 1,
        },
      },
      where: {
        platformId,
        customerId,
      },
      skip: offset,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async countVisitsByCustomerId(platformId: number, customerId: number) {
    return this.prisma.clinicServiceVisit.count({
      where: {
        platformId,
        customerId,
      },
    });
  }

  // PRESCRIPTION
  async getMedicalRecordInfoByVisitId(platformId: number, visitId: number) {
    const info = await this.prisma.kysely.selectFrom('formServiceFieldResponses as fieldResponse')
      .leftJoin('formServiceFields as field', 'field.id', 'fieldResponse.fieldId')
      .leftJoin('formServiceFormResponses as formResponse', 'formResponse.id', 'fieldResponse.responseId')
      .where('field.label', 'in', [FIELDS.DOCTOR_NOTES, FIELDS.RE_EXAMINATION_DATE, FIELDS.DIAGNOSIS])
      .where('formResponse.referenceCode', '=', visitId.toString())
      .where('fieldResponse.isActive', '=', true)
      .where('fieldResponse.platformId', '=', platformId)
      .select(['fieldResponse.id', 'field.id as fieldId', 'field.label', 'fieldResponse.metadata'])
      .orderBy('fieldResponse.id', 'asc')
      .execute();

    const result = {
      visitId,
      diagnosis: (info.find((item) => item.label === FIELDS.DIAGNOSIS)?.metadata as { value: string } | undefined)?.value,
      doctorNotes: (info.find((item) => item.label === FIELDS.DOCTOR_NOTES)?.metadata as { value: string } | undefined)?.value,
      reExaminationDate: (info.find((item) => item.label === FIELDS.RE_EXAMINATION_DATE)?.metadata as { value: string } | undefined)?.value,
    };

    return result;
  }

  async getPrescriptionByVisitId(platformId: number, visitId: number) {
    const prescription = await this.prisma.clinicServicePrescription.findFirst({
      where: {
        platformId,
        visitId,
      },
      include: {
        items: {
          where: {
            isActive: true,
          },
        },
      },
    });

    return prescription;
  }

  async getVisitById(platformId: number, visitId: number) {
    return this.prisma.clinicServiceVisit.findFirst({
      select: {
        id: true,
        createdAt: true,
        staffId: true,
        staffName: true,
        staffLegalName: true,
        checkupFormFileUrl: true,
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
        visitMovements: {
          where: {
            servedStaffTitle: {
              name: {
                contains: 'điều dưỡng',
                mode: 'insensitive',
              },
            },
          },
          select: {
            id: true,
            servedStaffId: true,
            servedStaffName: true,
          },
          orderBy: {
            createdAt: SortOrder.DESC,
          },
          take: 1,
        },
      },
      where: {
        platformId,
        id: visitId,
      },
    });
  }

  async getVisitWithWaitingCount(platformId: number, customerId: number) {
    const today = moment().tz(TIMEZONE_VN).clone().startOf('days')
      .toDate();
    const tomorrow = moment().tz(TIMEZONE_VN).add(1, 'days').clone()
      .startOf('days')
      .toDate();

    return this.prisma.kysely
      .selectFrom('clinicServiceVisitMovements as csvm')
      .leftJoin('clinicServiceVisits as csv', 'csvm.visitId', 'csv.id')
      .where('csvm.platformId', '=', platformId)
      .where('csv.customerId', '=', customerId)
      .where('csvm.createdAt', '>=', today)
      .where('csvm.createdAt', '<', tomorrow)
      .where('csvm.isActive', '=', true)
      .where('csvm.isHidden', '=', false)
      .select((eb) => [
        'csv.index as visitIndex',
        eb.selectFrom('clinicServiceVisitMovements as sub_csvm')
          .select(eb.fn.countAll().as('count'))
          .whereRef('sub_csvm.queueId', '=', 'csvm.queueId')
          .whereRef('sub_csvm.createdAt', '<', 'csvm.createdAt')
          .where('sub_csvm.createdAt', '>=', today)
          .where('sub_csvm.isActive', '=', true)
          .where('sub_csvm.isHidden', '=', false)
          .as('waitingCount'),
      ])
      .executeTakeFirst();
  }

  async getQueueMovementStatsByCustomer(platformId: number, customerId: number) {
    const today = moment().tz(TIMEZONE_VN).clone().startOf('days')
      .toDate();
    const tomorrow = moment().tz(TIMEZONE_VN).add(1, 'days').clone()
      .startOf('days')
      .toDate();

    const result = await this.prisma.kysely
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
        .where('r.platformId', '=', platformId)
        .where('baseVisit.customerId', '=', customerId)
        .where('r.createdAt', '>=', today)
        .where('r.createdAt', '<', tomorrow)
        .where('r.isActive', '=', true)
        .where('r.isHidden', '=', false)
        .orderBy('r.createdAt', 'desc')
        .limit(1))
      .selectFrom('ref')
      .innerJoin('clinicServiceVisitMovements as m', (join) => join
        .onRef('m.queueId', '=', 'ref.queueId')
        .on('m.isActive', '=', true)
        .on('m.isHidden', '=', false)
        .on('m.platformId', '=', platformId)
        .on('m.createdAt', '>=', today)
        .on('m.createdAt', '<', tomorrow))
      .innerJoin('clinicServiceVisits as v', 'v.id', 'm.visitId')
      .select([
        sql<number>`COUNT(*) FILTER (
          WHERE (
            (CAST(v.appointment_status AS TEXT) <> ${AppointmentStatus.NO_APPOINTMENT})
            OR (m.created_at < ref.created_at)
          )
          AND DATE(m.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') = DATE(ref.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')
          AND m.id != ref.id
        )`
          .as('count'),
        sql<number>`COUNT(*) FILTER (
          WHERE (
            (CAST(v.appointment_status AS TEXT) <> ${AppointmentStatus.NO_APPOINTMENT})
            OR (m.created_at < ref.created_at)
          )
          AND v.is_information_form_filled_by_pharmacist
          AND DATE(m.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') = DATE(ref.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')
          AND m.id != ref.id
        )`
          .as('filledByPharmacistCount'),
        sql<number>`COUNT(*) FILTER (
          WHERE (
            (CAST(v.appointment_status AS TEXT) <> ${AppointmentStatus.NO_APPOINTMENT})
            OR (m.created_at < ref.created_at)
          )
          AND NOT v.is_information_form_filled_by_pharmacist
          AND DATE(m.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') = DATE(ref.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')
          AND m.id != ref.id
        )`
          .as('notFilledByPharmacistCount'),
      ])
      .select('ref.id as refId')
      .select('ref.visitIndex as visitIndex')
      .select('ref.queueId as queueId')
      .groupBy('ref.id')
      .groupBy('ref.visitIndex')
      .groupBy('ref.queueId')
      .executeTakeFirst();

    if (!result?.refId) {
      return null;
    }

    return {
      count: Number(result?.count ?? 0),
      visitIndex: result?.visitIndex,
      queueId: result?.queueId,
      filledByPharmacistCount: Number(result?.filledByPharmacistCount ?? 0),
      notFilledByPharmacistCount: Number(result?.notFilledByPharmacistCount ?? 0),
    };
  }
}
