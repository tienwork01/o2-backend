import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FilterDiseasesDto } from './dtos/filter-diseases.dto';

@Injectable()
export class DiseasesRepository {
  constructor(private readonly prismaService: PrismaService) { }

  private queryFilter(platformId: number, filter: FilterDiseasesDto) {
    return this.prismaService.kysely
      .selectFrom('integrationServiceDiseases as diseases')
      .where('diseases.platformId', '=', platformId)
      .$if(filter.isActive !== undefined, (qb) => qb.where('diseases.isActive', '=', filter.isActive))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('diseases.diseaseCode', 'ilike', `%${filter.search}%`),
          eb('diseases.diseaseCodePlain', 'ilike', `%${filter.search}%`),
          eb('diseases.diseaseNameEn', 'ilike', `%${filter.search}%`),
          eb('diseases.diseaseNameVi', 'ilike', `%${filter.search}%`),
        ])));
  }

  async count(platformId: number, filter: FilterDiseasesDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('diseases.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findAll(platformId: number, filter: FilterDiseasesDto) {
    return this.queryFilter(platformId, filter)
      .selectAll('diseases')
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      .orderBy('diseases.createdAt', 'desc')
      .orderBy('diseases.diseaseCode', 'asc')
      .execute();
  }

  async create(data: Prisma.IntegrationServiceDiseaseUncheckedCreateInput) {
    return this.prismaService.integrationServiceDisease.create({
      data,
    });
  }

  async update(id: number, data: Prisma.IntegrationServiceDiseaseUncheckedUpdateInput) {
    return this.prismaService.integrationServiceDisease.update({
      where: { id },
      data,
    });
  }

  async findOneByDiseaseCodeOrDiseaseCodePlain(platformId: number, diseaseCode: string, diseaseCodePlain: string) {
    return this.prismaService.integrationServiceDisease.findFirst({
      where: {
        platformId,
        OR: [
          { diseaseCode },
          { diseaseCodePlain },
        ],
        isActive: true,
      },
    });
  }

  async findOneById(platformId: number, id: number) {
    return this.prismaService.integrationServiceDisease.findFirst({
      where: {
        platformId,
        id,
        OR: [
          { isActive: true },
          { isActive: false },
        ],
      },
    });
  }

  async findByDiagnosis(platformId: number, diagnosis: string) {
    return this.prismaService.integrationServiceDisease.findFirst({
      where: {
        platformId,
        diagnosis,
        diseaseCode: {
          not: null,
        },
      },
      orderBy: {
        id: 'desc',
      },
    });
  }

  async getActiveDisease(platformId: number) {
    return this.prismaService.integrationServiceDisease.findMany({
      where: {
        platformId,
        isActive: true,
      },
      select: {
        diagnosis: true,
      },
    });
   }
}
