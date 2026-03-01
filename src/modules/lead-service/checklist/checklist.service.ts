import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { ChecklistRepository } from './checklist.repository';
import { CreateChecklistDto } from './dto/create-checklist.dto';
import { StatusRepository } from '../statuses/status.repository';
import { UpdateChecklistDto } from './dto/update-checklist.dto';

@Injectable()
export class ChecklistService {
  constructor(
    private readonly checklistRepository: ChecklistRepository,
    private readonly statusRepository: StatusRepository,
  ) { }

  async findAll(platformId: number) {
    return this.checklistRepository.findAll(platformId);
  }

  async findAllWithByLeadId(platformId: number, leadId: number) {
    return this.checklistRepository.findAllWithByLeadId(platformId, leadId);
  }

  async create(platformId: number, createChecklistDto: CreateChecklistDto) {
    const status = await this.statusRepository.findById(createChecklistDto.statusId);

    if (!status) {
      throw new BaseException(Errors.LEAD.STATUS_NOT_FOUND);
    }

    const DEFAULT_SORT_ORDER = 0;

    const checklist = await this.checklistRepository.create(platformId, {
      description: createChecklistDto.description,
      isActive: createChecklistDto.isActive,
      statusId: createChecklistDto.statusId,
      statusName: status.name,
      sortOrder: createChecklistDto.sortOrder || DEFAULT_SORT_ORDER,
    });
    return checklist;
  }

  async deleteById(platformId: number, id: number) {
    const checklist = await this.checklistRepository.findById(platformId, id);

    if (!checklist) {
      throw new BaseException(Errors.LEAD.CHECKLIST_NOT_FOUND);
    }

    return this.checklistRepository.deleteById(platformId, id);
  }

  async updateById(platformId: number, id: number, updateChecklistDto: UpdateChecklistDto) {
    const checklist = await this.checklistRepository.findById(platformId, id);

    if (!checklist) {
      throw new BaseException(Errors.LEAD.CHECKLIST_NOT_FOUND);
    }

    return this.checklistRepository.updateById(platformId, id, {
      description: updateChecklistDto.description,
      isActive: updateChecklistDto.isActive,
    });
  }
}
