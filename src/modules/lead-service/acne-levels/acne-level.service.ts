import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors, QUEUE_NAME } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { AcneLevelsRepository } from './acne-level.repository';
import { CreateAcneLevelDto } from './dto/create-acne-level.dto';
import { FilterAcneLevelDto } from './dto/filter-acne-level';
import { UpdateAcneLevelDto } from './dto/update-acne-level.dto';

@Injectable()
export class AcneLevelService {
  constructor(
    private readonly acneLevelsRepository: AcneLevelsRepository,
    @InjectQueue(QUEUE_NAME.UPDATE_LEAD_ACNE_LEVEL) private readonly updateLeadAcneLevelQueue: Queue,
  ) { }

  async findAll(platformId: number, filter: FilterAcneLevelDto) {
    const data = await this.acneLevelsRepository.findAll(platformId, filter);
    const count = await this.acneLevelsRepository.count(platformId, filter);
    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async create(platformId: number, data: CreateAcneLevelDto) {
    const findByName = await this.acneLevelsRepository.findByName(platformId, data.name);

    if (findByName) {
      throw new BaseException(Errors.LEAD.ACNE_LEVEL_NAME_ALREADY_EXISTS);
    }

    const findOverlap = await this.acneLevelsRepository.findOverlap(platformId, data.minScore, data.maxScore || null);

    if (findOverlap.length > 0) {
      throw new BaseException(Errors.LEAD.ACNE_LEVEL_OVERLAPPING);
    }

    return this.acneLevelsRepository.create({
      platformId,
      ...data,
    });
  }

  async findById(platformId: number, id: number) {
    const found = await this.acneLevelsRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.ACNE_LEVEL_NOT_FOUND);
    }
    return found;
  }

  async update(platformId: number, id: number, data: UpdateAcneLevelDto) {
    const findById = await this.acneLevelsRepository.findById(platformId, id);

    if (!findById) {
      throw new BaseException(Errors.LEAD.ACNE_LEVEL_NOT_FOUND);
    }

    const willBeActive = data.isActive !== undefined ? data.isActive : findById.isActive;
    const nameToCheck = data.name ?? findById.name;

    if (willBeActive && nameToCheck) {
      const findByName = await this.acneLevelsRepository.findByName(platformId, nameToCheck);
      if (findByName && findByName.id !== id && findByName.isActive) {
        throw new BaseException(Errors.LEAD.ACNE_LEVEL_NAME_ALREADY_EXISTS);
      }
    }

    if (willBeActive) {
      const minScore = data.minScore !== undefined ? data.minScore : findById.minScore;
      const maxScore = data.maxScore !== undefined ? data.maxScore : findById.maxScore;
      const findOverlap = await this.acneLevelsRepository.findOverlap(platformId, minScore, maxScore);

      if (findOverlap.length > 0 && findOverlap.some((item) => item.id !== id)) {
        throw new BaseException(Errors.LEAD.ACNE_LEVEL_OVERLAPPING);
      }
    }

    await this.updateLeadAcneLevelQueue.add(QUEUE_NAME.UPDATE_LEAD_ACNE_LEVEL, {
      platformId,
      acneLevelId: id,
    });

    return this.acneLevelsRepository.update(platformId, id, data);
  }
}
