import { PurchasingConfigurationType } from '@n-database/kysely/enums';
import { GetUserDto } from '@n-dtos';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { PurchasingServiceConfiguration } from '@prisma/client';
import { ConfigurationRepository } from './configuration.repository';
import { UpsertConfigurationsDto } from './dtos/upsert-configuration.dto';
import { FilterConfigurationDto } from './dtos/filter-configuration.dto';

@Injectable()
export class ConfigurationService {
  constructor(
    private readonly configurationRepository: ConfigurationRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findMany(platformId: number, filter: FilterConfigurationDto) {
    return this.configurationRepository.findMany(platformId, filter);
  }

  async updateMany(creatorUser: GetUserDto, data: UpsertConfigurationsDto) {
    const { id: creatorId, name: creatorName, platformId } = creatorUser;

    const configurations = await this.configurationRepository.findMany(platformId, {});

    const configurationsToDisable: PurchasingServiceConfiguration[] = [];
    const configurationsToKeep: PurchasingServiceConfiguration[] = [];

    const configurationsToCreateNew = data.configurations.filter((configuration) => {
      const existingConfiguration = configurations.find((c) => c.name === configuration.name);
      if (existingConfiguration?.value !== configuration.value) {
        configurationsToDisable.push(existingConfiguration);
        return true;
      }
      configurationsToKeep.push(existingConfiguration);
      return false;
    });

    const result = await this.txHost.withTransaction(async () => {
      const configurationIds = configurationsToDisable.filter(Boolean).map((configuration) => configuration.id);
      if (configurationIds.length) {
        await this.configurationRepository.updateManyByIds(configurationIds, {
          isActive: false,
        });
      }

      const createdConfigurations = await this.configurationRepository.createMany(configurationsToCreateNew.map((configuration) => ({
        ...configuration,
        platformId,
        creatorId,
        creatorName,
      })));

      return [...createdConfigurations, ...configurationsToKeep];
    });

    return result;
  }

  async findLatest(platformId: number, type: PurchasingConfigurationType) {
    return this.configurationRepository.findLatest(platformId, type);
  }
}
