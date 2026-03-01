import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { CategoryType } from '@prisma/client';
import { NotesRepository } from './notes.repository';
import { FilterNoteParams } from './dtos/filter-note.dto';
import { CustomerRepository } from '../customers/customer.repository';
import { CategoriesRepository } from '../categories/categories.repository';
import { CreateNoteParams } from './dtos/create-note.dto';
import { UpdateNoteParams } from './dtos/update-note.dto';
import { CreatorInfo } from './dtos/creator-info.dto';

@Injectable()
export class NotesService {
  constructor(
    private readonly noteRepository: NotesRepository,
    private readonly customerRepository: CustomerRepository,
    private readonly categoryRepository: CategoriesRepository,
  ) { }

  async getListNote(platformId: number, page: number, pageSize: number, filter: FilterNoteParams) {
    if ((filter.sortBy && filter.sortBy !== 'createdAt') || (!filter.sortBy && filter.sortDirection)) {
      throw new BaseException(Errors.INVALID_INPUT);
    }

    const customer = await this.customerRepository.getCustomerById(filter.customerId);
    if (!customer) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_NOT_FOUND);
    }

    if (filter.creatorTitleIds && filter.creatorTitleIds.length > 0) {
      const isExist = await this.categoryRepository.checkCategoriesExistence(filter.creatorTitleIds, platformId);
      if (!isExist) {
        throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
      }
    }

    if (filter.receivedTitleIds && filter.receivedTitleIds.length > 0) {
      const isExist = await this.categoryRepository.checkCategoriesExistence(filter.receivedTitleIds, platformId);
      if (!isExist) {
        throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
      }
      const allTitle = await this.categoryRepository.getGeneralCategory(platformId, CategoryType.title);

      filter.receivedTitleIds.push(allTitle.id);
    }

    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const count = await this.noteRepository.count(platformId, filter);
    const listNote = await this.noteRepository.getListNote(platformId, offset, limit, filter);

    return {
      page,
      pageSize: limit,
      totalPage: Math.ceil(count / limit),
      count,
      items: listNote,
    };
  }

  async createNote(platformId: number, data: CreateNoteParams, creatorInfo: CreatorInfo) {
    if (!creatorInfo.creatorTitleIds) {
      throw new BaseException(Errors.NOTE.CREATOR_ERROR);
    }

    const uniqueTitleIds = [...new Set([...data.receivedTitleIds, ...creatorInfo.creatorTitleIds])];
    const isExistCate = await this.categoryRepository.checkCategoriesExistence(
      uniqueTitleIds,
      platformId,
      CategoryType.title,
    );
    if (!isExistCate) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const customer = await this.customerRepository.getCustomerById(data.customerId);
    if (!customer) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_NOT_FOUND);
    }

    return this.noteRepository.create({
      data: {
        platformId,
        creatorId: creatorInfo.creatorId,
        creatorPhone: creatorInfo.creatorPhone,
        creatorName: creatorInfo.creatorName,
        creatorAvatar: creatorInfo.creatorAvatar,
        receivedTitles: {
          create: data.receivedTitleIds.map((receivedTitleId) => ({ platformId, receivedTitleId })),
        },
        customerId: data.customerId,
        creatorTitleId: creatorInfo.creatorTitleIds[0],
        note: data.note.trim(),
      },
    });
  }

  async updateNote(id: number, platformId: number, data: UpdateNoteParams) {
    const { receivedTitleIds } = data;

    const note = await this.noteRepository.getNoteById(platformId, id, {
      receivedTitles: true,
    });
    if (!note) {
      throw new BaseException(Errors.NOTE.NOTE_NOT_FOUND);
    }

    if (receivedTitleIds) {
      const isExistCate = await this.categoryRepository.checkCategoriesExistence(receivedTitleIds, platformId, CategoryType.title);
      if (!isExistCate) {
        throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
      }
    }

    const titleIds = note.receivedTitles.map((({ receivedTitleId }) => receivedTitleId));
    const titlesToCreate = receivedTitleIds.filter((receivedId) => !titleIds.includes(receivedId));
    const titlesToDelete = titleIds.filter((titleId) => !receivedTitleIds.includes(titleId));

    return this.noteRepository.update(id, platformId, {
      note: data?.note?.trim() ?? note.note,
      receivedTitles: {
        createMany: {
          data: titlesToCreate.map((receivedTitleId) => ({ platformId, receivedTitleId })),
        },
        deleteMany: { receivedTitleId: { in: titlesToDelete } },
      },
    });
  }

  async deleteNote(id: number, platformId: number, creatorId: number) {
    const note = await this.noteRepository.getNoteById(platformId, id);

    if (!note) {
      throw new BaseException(Errors.NOTE.NOTE_NOT_FOUND);
    }

    if (note.creatorId !== creatorId) {
      throw new BaseException(Errors.NOTE.CREATOR_ERROR);
    }

    return this.noteRepository.deleteNote(id, platformId);
  }
}
