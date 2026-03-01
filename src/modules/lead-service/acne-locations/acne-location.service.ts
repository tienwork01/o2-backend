import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors, QUEUE_NAME } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { AcneLocationsRepository } from './acne-location.repository';
import { CreateAcneLocationDto } from './dto/create-acne-location.dto';
import { FilterAcneLocationDto } from './dto/filter-acne-location';
import { UpdateAcneLocationDto } from './dto/update-acne-location.dto';

@Injectable()
export class AcneLocationService {
  constructor(
    private readonly acneLocationsRepository: AcneLocationsRepository,
    @InjectQueue(QUEUE_NAME.UPDATE_LEAD_ACNE_LEVEL) private readonly updateLeadAcneLevelQueue: Queue,
  ) { }

  async findAll(platformId: number, filter: FilterAcneLocationDto) {
    const data = await this.acneLocationsRepository.findAll(platformId, filter);
    const count = await this.acneLocationsRepository.count(platformId, filter);
    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async create(platformId: number, data: CreateAcneLocationDto) {
    const findByName = await this.acneLocationsRepository.findByName(platformId, data.name);

    if (findByName) {
      throw new BaseException(Errors.LEAD.ACNE_LOCATION_NAME_ALREADY_EXISTS);
    }

    return this.acneLocationsRepository.create({
      platformId,
      ...data,
    });
  }

  async update(platformId: number, id: number, data: UpdateAcneLocationDto) {
    const findById = await this.acneLocationsRepository.findById(platformId, id);
    if (!findById) throw new BaseException(Errors.LEAD.ACNE_LOCATION_NOT_FOUND);

    const willBeActive = data.isActive ?? findById.isActive;
    const nameToCheck = data.name ?? findById.name;

    if (willBeActive && nameToCheck) {
      const existing = await this.acneLocationsRepository.findByName(platformId, nameToCheck);
      if (existing?.id !== id && existing?.isActive) {
        throw new BaseException(Errors.LEAD.ACNE_LOCATION_NAME_ALREADY_EXISTS);
      }
    }

    if (willBeActive) {
      await this.updateLeadAcneLevelQueue.add(QUEUE_NAME.UPDATE_LEAD_ACNE_LEVEL, {
        platformId,
        acneLocationId: id,
      });
    }

    return this.acneLocationsRepository.update(platformId, id, data);
  }

  async findById(platformId: number, id: number) {
    const found = await this.acneLocationsRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.ACNE_LOCATION_NOT_FOUND);
    }
    return found;
  }
}
