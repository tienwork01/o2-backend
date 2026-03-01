import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { LeadTypesRepository } from './lead-type.repository';
import {
  CreateLeadTypeDto, UpdateLeadTypeDto,
} from './dto/create-lead-type.dto';
import { FilterLeadTypeDto } from './dto/filter-lead-type';

@Injectable()
export class LeadTypeService {
  constructor(
    private readonly leadTypesRepository: LeadTypesRepository,
  ) { }

  async findAll(platformId: number, filter: FilterLeadTypeDto) {
    const data = await this.leadTypesRepository.findAll(platformId, filter);
    const count = await this.leadTypesRepository.count(platformId, filter);
    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async create(platformId: number, data: CreateLeadTypeDto) {
    const findByName = await this.leadTypesRepository.findByName(platformId, data.name);

    if (findByName) {
      throw new BaseException(Errors.LEAD.LEAD_TYPE_NAME_ALREADY_EXISTS);
    }

    const findOverlap = await this.leadTypesRepository.findOverlap(platformId, data.minPoint, data.maxPoint);

    if (findOverlap.length > 0) {
      throw new BaseException(Errors.LEAD.LEAD_TYPE_OVERLAPPING);
    }

    return this.leadTypesRepository.create({
      platformId,
      ...data,
    });
  }

  async update(platformId: number, id: number, data: UpdateLeadTypeDto) {
    const findById = await this.leadTypesRepository.findById(platformId, id);

    if (!findById) {
      throw new BaseException(Errors.LEAD.LEAD_TYPE_NOT_FOUND);
    }

    const willBeActive = data.isActive !== undefined ? data.isActive : findById.isActive;

    if (willBeActive && data.name) {
      const findByName = await this.leadTypesRepository.findByName(platformId, data.name);
      if (findByName && findByName.id !== id) {
        throw new BaseException(Errors.LEAD.LEAD_TYPE_NAME_ALREADY_EXISTS);
      }
    }

    if (willBeActive) {
      const minPoint = data.minPoint !== undefined ? data.minPoint : findById.minPoint;
      const maxPoint = data.maxPoint !== undefined ? data.maxPoint : findById.maxPoint;
      const findOverlap = await this.leadTypesRepository.findOverlap(platformId, minPoint, maxPoint);

      if (findOverlap.length > 0 && findOverlap.some((item) => item.id !== id)) {
        throw new BaseException(Errors.LEAD.LEAD_TYPE_OVERLAPPING);
      }
    }

    return this.leadTypesRepository.update(platformId, id, data);
  }
}
