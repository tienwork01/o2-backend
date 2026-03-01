import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { ReadinessStagesRepository } from './readiness-stage.repository';
import { CreateReadinessStageDto } from './dto/create-readiness-stage.dto';
import { UpdateReadinessStageDto } from './dto/update-readiness-stage.dto';
import { FilterReadinessStageDto } from './dto/filter-readiness-stage.dto';

@Injectable()
export class ReadinessStageService {
  constructor(
    private readonly readinessStagesRepository: ReadinessStagesRepository,
  ) { }

  private validateRange(minScore: number, maxScore: number | null) {
    if (maxScore !== null && maxScore < minScore) {
      throw new BaseException(Errors.LEAD.READINESS_STAGE_INVALID_RANGE);
    }
  }

  async findAll(platformId: number, filter: FilterReadinessStageDto) {
    const data = await this.readinessStagesRepository.findAll(platformId, filter);
    const count = await this.readinessStagesRepository.count(platformId, filter);
    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async create(platformId: number, data: CreateReadinessStageDto) {
    const maxScore = data.maxScore ?? null;
    this.validateRange(data.minScore, maxScore);

    const existedByName = await this.readinessStagesRepository.findByName(platformId, data.name);
    if (existedByName) {
      throw new BaseException(Errors.LEAD.READINESS_STAGE_NAME_ALREADY_EXISTS);
    }

    const overlaps = await this.readinessStagesRepository.findOverlap(platformId, data.minScore, maxScore);
    if (overlaps.length > 0) {
      throw new BaseException(Errors.LEAD.READINESS_STAGE_OVERLAPPING);
    }

    return this.readinessStagesRepository.create({
      platformId,
      ...data,
      maxScore,
    });
  }

  async findById(platformId: number, id: number) {
    const found = await this.readinessStagesRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.READINESS_STAGE_NOT_FOUND);
    }
    return found;
  }

  async update(platformId: number, id: number, data: UpdateReadinessStageDto) {
    const found = await this.readinessStagesRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.READINESS_STAGE_NOT_FOUND);
    }

    const minScore = data.minScore !== undefined ? data.minScore : found.minScore;
    const maxScore = data.maxScore !== undefined ? data.maxScore : (found.maxScore ?? null);
    const normalizedMax = maxScore ?? null;
    this.validateRange(minScore, normalizedMax);

    const willBeActive = data.isActive !== undefined ? data.isActive : found.isActive;
    const nameToCheck = data.name ?? found.name;

    if (willBeActive && nameToCheck) {
      const existedByName = await this.readinessStagesRepository.findByName(platformId, nameToCheck);
      if (existedByName && existedByName.id !== id) {
        throw new BaseException(Errors.LEAD.READINESS_STAGE_NAME_ALREADY_EXISTS);
      }
    }

    if (willBeActive) {
      const overlaps = await this.readinessStagesRepository.findOverlap(platformId, minScore, normalizedMax);
      if (overlaps.length > 0 && overlaps.some((item) => item.id !== id)) {
        throw new BaseException(Errors.LEAD.READINESS_STAGE_OVERLAPPING);
      }
    }

    return this.readinessStagesRepository.update(platformId, id, data);
  }
}
