import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors, QUEUE_NAME } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { LesionsRepository } from './lesion.repository';
import { CreateLesionDto } from './dto/create-lesion.dto';
import { FilterLesionDto } from './dto/filter-lesion';
import { UpdateLesionDto } from './dto/update-lesion.dto';

@Injectable()
export class LesionService {
  constructor(
    private readonly lesionsRepository: LesionsRepository,
    @InjectQueue(QUEUE_NAME.UPDATE_LEAD_ACNE_LEVEL) private readonly updateLeadAcneLevelQueue: Queue,
  ) { }

  async findAll(platformId: number, filter: FilterLesionDto) {
    const data = await this.lesionsRepository.findAll(platformId, filter);
    const count = await this.lesionsRepository.count(platformId, filter);
    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async findById(platformId: number, id: number) {
    const found = await this.lesionsRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.LESION_NOT_FOUND);
    }
    return found;
  }

  async create(platformId: number, data: CreateLesionDto) {
    const findByName = await this.lesionsRepository.findByName(platformId, data.name);

    if (findByName) {
      throw new BaseException(Errors.LEAD.LESION_NAME_ALREADY_EXISTS);
    }

    return this.lesionsRepository.create({
      platformId,
      ...data,
    });
  }

  async update(platformId: number, id: number, data: UpdateLesionDto) {
    const findById = await this.lesionsRepository.findById(platformId, id);

    if (!findById) {
      throw new BaseException(Errors.LEAD.LESION_NOT_FOUND);
    }

    const willBeActive = data.isActive !== undefined ? data.isActive : findById.isActive;
    const nameToCheck = data.name ?? findById.name;

    if (willBeActive && nameToCheck) {
      const findByName = await this.lesionsRepository.findByName(platformId, nameToCheck);
      if (findByName && findByName.id !== id && findByName.isActive) {
        throw new BaseException(Errors.LEAD.LESION_NAME_ALREADY_EXISTS);
      }
    }

    if (willBeActive) {
      await this.updateLeadAcneLevelQueue.add(QUEUE_NAME.UPDATE_LEAD_ACNE_LEVEL, {
        platformId,
        lesionId: id,
      });
    }

    return this.lesionsRepository.update(platformId, id, data);
  }
}
