import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { ReadinessCriteriasRepository } from './readiness-criteria.repository';
import { CreateReadinessCriteriaDto } from './dto/create-readiness-criteria.dto';
import { UpdateReadinessCriteriaDto } from './dto/update-readiness-criteria.dto';
import { FilterReadinessCriteriaDto } from './dto/filter-readiness-criteria.dto';

@Injectable()
export class ReadinessCriteriaService {
  constructor(
    private readonly readinessCriteriaRepository: ReadinessCriteriasRepository,
  ) { }

  async findAll(platformId: number, filter: FilterReadinessCriteriaDto) {
    const data = await this.readinessCriteriaRepository.findAll(platformId, filter);
    const count = await this.readinessCriteriaRepository.count(platformId, filter);
    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async create(platformId: number, data: CreateReadinessCriteriaDto) {
    const existed = await this.readinessCriteriaRepository.findByName(platformId, data.name);
    if (existed) {
      throw new BaseException(Errors.LEAD.READINESS_CRITERIA_NAME_ALREADY_EXISTS);
    }

    return this.readinessCriteriaRepository.create({
      platformId,
      ...data,
    });
  }

  async findById(platformId: number, id: number) {
    const found = await this.readinessCriteriaRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.READINESS_CRITERIA_NOT_FOUND);
    }
    return found;
  }

  async update(platformId: number, id: number, data: UpdateReadinessCriteriaDto) {
    const found = await this.readinessCriteriaRepository.findById(platformId, id);
    if (!found) {
      throw new BaseException(Errors.LEAD.READINESS_CRITERIA_NOT_FOUND);
    }

    const willBeActive = data.isActive !== undefined ? data.isActive : found.isActive;
    const nameToCheck = data.name ?? found.name;

    if (willBeActive && nameToCheck) {
      const existed = await this.readinessCriteriaRepository.findByName(platformId, nameToCheck);
      if (existed && existed.id !== id) {
        throw new BaseException(Errors.LEAD.READINESS_CRITERIA_NAME_ALREADY_EXISTS);
      }
    }

    return this.readinessCriteriaRepository.update(platformId, id, data);
  }
}
