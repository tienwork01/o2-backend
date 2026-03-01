import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { CustomerRepository } from '@n-modules/customer-service/customers/customer.repository';
import { ImportantNoteRepository } from './important-notes.repository';
import { CreateImportantNoteParams } from './dtos/create-important-note.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterImportantNoteParams } from './dtos/filter-important-note.dto';
import { UpdateImportantNoteParams } from './dtos/update-important-note.dto';

@Injectable()
export class ImportantNoteService {
  constructor(
    private readonly importantNoteRepository: ImportantNoteRepository,
    private readonly customerRepository: CustomerRepository,
  ) { }

  async create(platformId: number, data: CreateImportantNoteParams, creatorInfo: CreatorInfo) {
    if (!creatorInfo.creatorTitleIds) {
      throw new BaseException(Errors.NOTE.CREATOR_ERROR);
    }

    const customer = await this.customerRepository.getCustomerById(data.customerId);
    if (!customer) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_NOT_FOUND);
    }

    return this.importantNoteRepository.create({
      data: {
        platformId,
        creatorId: creatorInfo.creatorId,
        creatorName: creatorInfo.creatorName,
        customerId: data.customerId,
        note: data.note.trim(),
      },
    });
  }

  async getList(platformId: number, page: number, pageSize: number, filter: FilterImportantNoteParams) {
    if ((filter.sortBy && filter.sortBy !== 'createdAt') || (!filter.sortBy && filter.sortDirection)) {
      throw new BaseException(Errors.INVALID_INPUT);
    }

    const customer = await this.customerRepository.getCustomerById(filter.customerId);
    if (!customer) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_NOT_FOUND);
    }

    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const count = await this.importantNoteRepository.count(platformId, filter);
    const listImportantNote = await this.importantNoteRepository.getList(platformId, offset, limit, filter);

    return {
      page,
      pageSize: limit,
      totalPage: Math.ceil(count / limit),
      count,
      items: listImportantNote,
    };
  }

  async update(id: number, platformId: number, data: UpdateImportantNoteParams) {
    const importantNote = await this.importantNoteRepository.getById(platformId, id);
    if (!importantNote) {
      throw new BaseException(Errors.NOTE.NOTE_NOT_FOUND);
    }

    return this.importantNoteRepository.update(id, platformId, {
      note: data?.note?.trim() ?? importantNote.note,
    });
  }

  async delete(id: number, platformId: number) {
    const importantNote = await this.importantNoteRepository.getById(platformId, id);

    if (!importantNote) {
      throw new BaseException(Errors.NOTE.NOTE_NOT_FOUND);
    }

    return this.importantNoteRepository.delete(id, platformId);
  }
}
