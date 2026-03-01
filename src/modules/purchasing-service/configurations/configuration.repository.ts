import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma, PurchasingConfigurationType } from '@prisma/client';
import { sql } from 'kysely';
import moment from 'moment-timezone';
import { FilterConfigurationDto } from './dtos/filter-configuration.dto';

@Injectable()
export class ConfigurationRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findMany(platformId: number, filter: FilterConfigurationDto) {
    return this.prismaService.kysely
      .selectFrom('purchasingServiceConfigurations as pscf')
      .distinctOn('pscf.name')
      .selectAll()
      .where('pscf.platformId', '=', platformId)
      .$if(!!filter.date, (query) => query.where('pscf.createdAt', '<=', moment(filter.date).tz(TIMEZONE_VN).endOf('day').toDate()))
      .orderBy('pscf.name')
      .orderBy('pscf.id', 'desc')
      .execute();
  }

  async updateManyByIds(ids: number[], data: Prisma.PurchasingServiceConfigurationUncheckedUpdateInput) {
    return this.txHost.tx.purchasingServiceConfiguration.updateMany({
      where: {
        id: {
          in: ids,
        },
        isActive: true,
      },
      data,
    });
  }

  async createMany(data: Prisma.PurchasingServiceConfigurationUncheckedCreateInput[]) {
    return this.txHost.tx.purchasingServiceConfiguration.createManyAndReturn({
      data,
    });
  }

  async updateConfiguration(
    platformId: number,
    data: Prisma.PurchasingServiceConfigurationUncheckedCreateInput,
  ) {
    const { name, value } = data;
    const existingConfiguration = await this.prismaService.purchasingServiceConfiguration.findFirst({
      where: {
        platformId,
        name,
      },
    });

    if (existingConfiguration?.value === value) {
      return existingConfiguration;
    }

    const transaction = await this.prismaService.$transaction(async (prismaTx) => {
      await prismaTx.purchasingServiceConfiguration.updateMany({
        where: {
          platformId,
          name,
          isActive: true,
        },
        data: {
          isActive: false,
        },
      });

      return prismaTx.purchasingServiceConfiguration.create({
        data,
      });
    });

    return transaction;
  }

  async findLatest(platformId: number, name: PurchasingConfigurationType) {
    return this.prismaService.kysely.selectFrom('purchasingServiceConfigurations')
      .where('platformId', '=', platformId)
      .where(sql<string>`CAST(name AS TEXT)`, '=', name)
      .orderBy('id', 'desc')
      .selectAll()
      .executeTakeFirst();
  }

  async findLatestByNameAndDate(platformId: number, name: PurchasingConfigurationType, date: Date) {
    const endOfDay = moment(date).tz(TIMEZONE_VN).endOf('day').toDate();

    return this.prismaService.kysely.selectFrom('purchasingServiceConfigurations')
      .where('platformId', '=', platformId)
      .where(sql<string>`CAST(name AS TEXT)`, '=', name)
      .where('createdAt', '<=', endOfDay)
      .orderBy('id', 'desc')
      .selectAll()
      .executeTakeFirst();
  }
}
