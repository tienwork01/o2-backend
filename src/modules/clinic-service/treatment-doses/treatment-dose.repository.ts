import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma, TreatmentDoseStatus } from '@prisma/client';
import { sql } from 'kysely';
import { FilterTreatmentDoseParams } from './dtos/filter-treatment-dose.dto';

@Injectable()
export class TreatmentDoseRepository {
  constructor(private readonly prisma: PrismaService) { }

  async create(data: Prisma.ClinicServiceTreatmentDoseCreateInput) {
    return this.prisma.clinicServiceTreatmentDose.create({ data });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.clinicServiceTreatmentDose.findUnique({ where: { id, platformId } });
  }

  async checkTreatmentDoseExistence(platformId: number, customerId: number, productActiveIngredientId: number) {
    return this.prisma.clinicServiceTreatmentDose.findFirst({
      where: {
        platformId,
        customerId,
        productActiveIngredientId,
        status: TreatmentDoseStatus.ACTIVE,
      },
    });
  }

  async findTreatmentDoses(platformId: number, filter: FilterTreatmentDoseParams, isFilterEndDate?: boolean) {
    return this.prisma.kysely
      .selectFrom('clinicServiceTreatmentDoses as cstd')
      .select([
        'cstd.id',
        'cstd.customerId',
        'cstd.productActiveIngredientId',
        'cstd.weight',
        'cstd.dosePerWeight',
        'cstd.status',
        'cstd.startDate',
        'cstd.endDate',
      ])
      .$if(!!filter.statuses, (qb) =>
        qb.where(
          sql`cstd.status::text`,
          'in',
          filter.statuses,
        ))
      .where('cstd.platformId', '=', platformId)
      .$if(isFilterEndDate, (qb) => qb.where('cstd.endDate', 'is', null))
      .$if(!!filter.customerIds?.length, (qb) => qb.where('cstd.customerId', 'in', filter.customerIds))
      .$if(!!filter.productActiveIngredientId, (qb) => qb.where('cstd.productActiveIngredientId', '=', filter.productActiveIngredientId))
      .$if(!!filter.treatmentDoseIds?.length, (qb) => qb.where('cstd.id', 'in', filter.treatmentDoseIds))
      .orderBy('cstd.createdAt desc')
      .execute();
  }
}
