import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Injectable } from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { CategoryRepository } from '../categories/category.repository';
import { VisitRepository } from '../visits/visit.repository';
import { CreateNoteParams } from './dtos/create-note.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterNoteParams } from './dtos/filter-note.dto';
import { NoteRepository } from './notes.repository';
import { UpdateNoteParams } from './dtos/update-note.dto';

@Injectable()
export class NoteService {
  constructor(
    private readonly noteRepository: NoteRepository,
    private readonly visitRepository: VisitRepository,
    private readonly categoryRepository: CategoryRepository,
  ) { }

  async getListNote(platformId: number, filter: FilterNoteParams) {
    const {
      page, pageSize, visitId, customerId, receivedTitleIds,
    } = filter;
    if (!visitId && !customerId) {
      throw new BaseException(Errors.INVALID_INPUT);
    }

    if (receivedTitleIds) {
      const allTitle = await this.getGeneralCategory(platformId, CategoryType.title);

      receivedTitleIds.push(allTitle.id);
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

    const visit = await this.visitRepository.getOne(platformId, data.visitId);

    if (!visit || visit?.visitMovements?.length === 0) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    return this.noteRepository.create({
      data: {
        platformId,
        creatorId: creatorInfo.creatorId,
        creatorPhone: creatorInfo.creatorPhone,
        creatorName: creatorInfo.creatorName,
        receivedTitles: {
          create: data.receivedTitleIds.map((receivedTitleId) => ({ platformId, receivedTitleId })),
        },
        visitId: data.visitId,
        creatorTitleId: creatorInfo.creatorTitleIds[0],
        note: data.note.trim(),
      },
    });
  }

  async updateNote(noteId: number, platformId: number, data: UpdateNoteParams) {
    const { receivedTitleIds } = data;

    const note = await this.noteRepository.getNoteById(platformId, noteId, {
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

    return this.noteRepository.update(noteId, platformId, {
      note: data?.note?.trim() ?? note.note,
      receivedTitles: {
        createMany: {
          data: titlesToCreate.map((receivedTitleId) => ({ platformId, receivedTitleId })),
        },
        deleteMany: { receivedTitleId: { in: titlesToDelete } },
      },
      isResolved: data.isResolved ?? note.isResolved,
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

  async getGeneralCategory(
    platformId: number,
    type: CategoryType,
  ) {
    return this.categoryRepository.getGeneralCategory(platformId, type);
  }
}
