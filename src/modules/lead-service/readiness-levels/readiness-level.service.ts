import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { ReadinessLevelsRepository } from './readiness-level.repository';
import { CreateReadinessLevelDto } from './dto/create-readiness-level.dto';
import { UpdateReadinessLevelDto } from './dto/update-readiness-level.dto';
import { FilterReadinessLevelDto } from './dto/filter-readiness-level.dto';

@Injectable()
export class ReadinessLevelService {
  constructor(
    private readonly readinessLevelsRepository: ReadinessLevelsRepository,
  ) { }

  async findAll(platformId: number, filter: FilterReadinessLevelDto) {
    const data = await this.readinessLevelsRepository.findAll(platformId, filter);
    const count = await this.readinessLevelsRepository.count(platformId, filter);
    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async create(platformId: number, data: CreateReadinessLevelDto) {
    const existedByName = await this.readinessLevelsRepository.findByName(platformId, data.name);
    if (existedByName) {
      throw new BaseException(Errors.LEAD.READINESS_LEVEL_NAME_ALREADY_EXISTS);
    }

    const existedByScore = await this.readinessLevelsRepository.findByScore(platformId, data.score);
    if (existedByScore) {
      throw new BaseException(Errors.LEAD.READINESS_LEVEL_SCORE_ALREADY_EXISTS);
    }

    return this.readinessLevelsRepository.create({
      platformId,
      ...data,
    });
  }

  async findById(platformId: number, id: number) {
    const found = await this.readinessLevelsRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.READINESS_LEVEL_NOT_FOUND);
    }
    return found;
  }

  async update(platformId: number, id: number, data: UpdateReadinessLevelDto) {
    const found = await this.readinessLevelsRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.READINESS_LEVEL_NOT_FOUND);
    }

    const willBeActive = data.isActive !== undefined ? data.isActive : found.isActive;

    if (willBeActive && data.name) {
      const existedByName = await this.readinessLevelsRepository.findByName(platformId, data.name);
      if (existedByName && existedByName.id !== id) {
        throw new BaseException(Errors.LEAD.READINESS_LEVEL_NAME_ALREADY_EXISTS);
      }
    }

    if (willBeActive && data.score !== undefined) {
      const existedByScore = await this.readinessLevelsRepository.findByScore(platformId, data.score);
      if (existedByScore && existedByScore.id !== id) {
        throw new BaseException(Errors.LEAD.READINESS_LEVEL_SCORE_ALREADY_EXISTS);
      }
    }

    return this.readinessLevelsRepository.update(platformId, id, data);
  }
}
