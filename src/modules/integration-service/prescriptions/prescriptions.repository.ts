import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import {
  PrescriptionSendStatus,
  Prisma,
} from '@prisma/client';
import { sql } from 'kysely';
import { FilterPrescriptionDto } from './dtos/filter-prescription.dto';

@Injectable()
export class PrescriptionsRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  queryFilter(platformId: number, filter: FilterPrescriptionDto) {
    return this.prismaService.kysely
      .selectFrom('integrationServicePrescriptions as prescriptions')
      .where('prescriptions.platformId', '=', platformId)
      .$if(!!filter.doctorIds, (qb) => qb.where('prescriptions.doctorId', 'in', filter.doctorIds))
      .$if(!!filter.senderIds, (qb) => qb.where('prescriptions.senderId', 'in', filter.senderIds))
      .$if(!!filter.createdFrom, (qb) => qb.where('prescriptions.prescriptionDate', '>=', filter.createdFrom))
      .$if(!!filter.createdTo, (qb) => qb.where('prescriptions.prescriptionDate', '<=', filter.createdTo))
      .$if(!!filter.sentFrom, (qb) => qb.where('prescriptions.sendDate', '>=', filter.sentFrom))
      .$if(!!filter.sentTo, (qb) => qb.where('prescriptions.sendDate', '<=', filter.sentTo))
      .$if(!!filter.minPrescriptionTime, (qb) =>
        qb.where(sql`TO_CHAR((prescriptions.prescription_date AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI')`, '>=', filter.minPrescriptionTime))
      .$if(!!filter.maxPrescriptionTime, (qb) =>
        qb.where(sql`TO_CHAR((prescriptions.prescription_date AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI')`, '<=', filter.maxPrescriptionTime))
      .$if(!!filter.isSent, (qb) => qb.where(sql`CAST(prescriptions.send_status AS TEXT)`, 'in', [PrescriptionSendStatus.SENT, PrescriptionSendStatus.FAILED]))
      .$if(filter.isSent === false, (qb) => qb.where(sql`CAST(prescriptions.send_status AS TEXT)`, '=', PrescriptionSendStatus.PENDING))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          ...(!Number.isNaN(Number(filter.search)) ? [eb(sql`CAST(prescriptions.customer_id AS TEXT)`, 'ilike', `%${filter.search}%`)] : []),
          eb('prescriptions.code', 'ilike', `%${filter.search}%`),
          eb('prescriptions.customerName', 'ilike', `%${filter.search}%`),
        ])));
  }

  async findAll(platformId: number, filter: FilterPrescriptionDto) {
    return this.queryFilter(platformId, filter)
      .select([
        'prescriptions.id as id',
        'prescriptions.customerId as customerId',
        'prescriptions.customerName as customerName',
        'prescriptions.prescriptionDate as prescriptionDate',
        'prescriptions.sendStatus as sendStatus',
        'prescriptions.sendDate',
        'prescriptions.doctorId as doctorId',
        'prescriptions.doctorName as doctorName',
        'prescriptions.senderId as senderId',
        'prescriptions.senderName as senderName',
        'prescriptions.customerAddress',
      ])
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      .$if(!!filter.isSent, (qb) => qb.orderBy('prescriptions.sendDate', 'desc'))
      .$if(!!filter.isSent === false, (qb) => qb.orderBy('prescriptions.prescriptionDate', 'desc'))

      .execute();
  }

  async count(platformId: number, filter: FilterPrescriptionDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('prescriptions.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async export(platformId: number, filter: FilterPrescriptionDto, offset: number, limit: number) {
    return this.queryFilter(platformId, filter)
      .leftJoin('integrationServicePrescriptionItems as items', (join) =>
        join
          .onRef('items.prescriptionId', '=', 'prescriptions.id')
          .on('items.isActive', '=', true))
      .leftJoin('integrationServiceCategories as categories', 'categories.id', 'items.uomId')
      .select([
        'prescriptions.code',
        'prescriptions.customerId',
        'prescriptions.customerName',
        'prescriptions.sex',
        'prescriptions.weight',
        'prescriptions.prescriptionDate',
        'prescriptions.doctorName',
        'prescriptions.senderName',
        'prescriptions.sendDate',
        'prescriptions.sendStatus',
        'prescriptions.type',
        'prescriptions.healthId',
        'prescriptions.identificationNumber',
        'prescriptions.birth',
        'prescriptions.healthInsuranceNumber',
        'prescriptions.diagnosisCode',
        'prescriptions.diagnosisName',
        'prescriptions.conclusion',
        'prescriptions.note',
        'prescriptions.advice',
        'prescriptions.appointmentDate',
        'prescriptions.guardianName',
        'prescriptions.guardianPhone',
        'prescriptions.guardianAddress',
        'prescriptions.digitalSignature',
        'items.productName',
        'items.quantity',
        'items.sku',
        'categories.name as uomName',
        'items.usageInstructions',
      ])
      .$if(!!filter.isSent, (qb) => qb.orderBy('prescriptions.sendDate', 'desc'))
      .$if(!!filter.isSent === false, (qb) => qb.orderBy('prescriptions.prescriptionDate', 'desc'))
      .offset(offset)
      .limit(limit)
      .execute();
  }

  async findById(platformId: number, id: number) {
    return this.prismaService.integrationServicePrescription.findUnique({
      where: {
        id,
        platformId,
      },
      include: {
        items: {
          include: {
            uom: true,
          },
          where: {
            isActive: true,
          },
        },
        errorLogs: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
  }

  async findMany(platformId: number, filter: Prisma.IntegrationServicePrescriptionWhereInput) {
    return this.prismaService.integrationServicePrescription.findMany({
      where: {
        ...filter,
        platformId,
      },
      include: {
        items: {
          include: {
            uom: true,
          },
          where: {
            isActive: true,
          },
        },
      },
    });
  }

  async create(data: Prisma.IntegrationServicePrescriptionUncheckedCreateInput) {
    return this.prismaService.integrationServicePrescription.create({
      data,
    });
  }

  async findNotSentByVisitId(platformId: number, visitId: number) {
    return this.prismaService.integrationServicePrescription.findMany({
      where: {
        platformId,
        visitId,
        sendStatus: {
          not: PrescriptionSendStatus.SENT,
        },
      },
    });
  }

  async findNotSentByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.integrationServicePrescription.findMany({
      where: {
        platformId,
        customerId,
        sendStatus: {
          not: PrescriptionSendStatus.SENT,
        },
      },
    });
  }

  async updateMany(where: Prisma.IntegrationServicePrescriptionWhereInput, data: Prisma.IntegrationServicePrescriptionUncheckedUpdateInput) {
    return this.prismaService.integrationServicePrescription.updateMany({
      where,
      data,
    });
  }

  async update(platformId: number, id: number, data: Prisma.IntegrationServicePrescriptionUncheckedUpdateInput) {
    return this.prismaService.integrationServicePrescription.update({
      where: {
        platformId,
        id,
      },
      data,
    });
  }

  async createErrorLog(data: Prisma.IntegrationServicePrescriptionErrorLogUncheckedCreateInput) {
    return this.prismaService.integrationServicePrescriptionErrorLog.create({
      data,
    });
  }

  async getByReferenceCode(platformId: number, referenceCode: string) {
    return this.prismaService.integrationServicePrescription.findFirst({
      where: {
        referenceCode,
        platformId,
      },
    });
  }

  async findByVisitId(platformId: number, visitId: number) {
    return this.prismaService.integrationServicePrescription.findFirst({
      where: {
        visitId,
        platformId,
      },
    });
  }

  async updatePrescriptionItems(
    platformId: number,
    prescriptionId: number,
    items: Prisma.IntegrationServicePrescriptionItemUncheckedCreateWithoutPrescriptionInput[],
  ) {
    await this.txHost.tx.integrationServicePrescriptionItem.updateMany({
      where: {
        platformId,
        prescriptionId,
      },
      data: {
        isActive: false,
      },
    });

    const result = await this.txHost.tx.integrationServicePrescription.update({
      where: {
        platformId,
        id: prescriptionId,
      },
      data: {
        items: {
          create: items,
        },
      },
    });

    return result;
  }
}
