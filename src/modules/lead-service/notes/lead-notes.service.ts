import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Inject, Injectable } from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { makePaginationResponse } from '@n-utils';
import { FindStaffByIdRequest, FindStaffByIdResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterLeadNoteDto } from './dtos/filter-note.dto';
import { UpdateLeadNoteDto } from './dtos/update-note.dto';
import { CategoryRepository } from '../categories/categories.repository';
import { LeadRepository } from '../leads/leads.repository';
import { LeadNoteRepository } from './lead-notes.repository';
import { CreateLeadNoteDto } from './dtos/create-note.dto';

@Injectable()
export class LeadNoteService {
  private authClient;

  constructor(
    private readonly leadNoteRepository: LeadNoteRepository,
    private readonly leadRepository: LeadRepository,
    private readonly categoryRepository: CategoryRepository,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
  ) {
    this.authClient = this.authGrpc.getService('AuthServices');
  }

  async getListNote(platformId: number, filter: FilterLeadNoteDto) {
    const {
      page, pageSize,
    } = filter;

    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const count = await this.leadNoteRepository.count(platformId, filter);
    const listNote = await this.leadNoteRepository.getListNote(platformId, offset, limit, filter);

    const staffIds = listNote.map((note) => note.creatorId);

    const findListStaffByIdsRequest = new FindStaffByIdRequest({
      platformId,
      staffIds,
    });

    const findListStaffByIds = this.authClient.findStaffById(findListStaffByIdsRequest);
    const result = new FindStaffByIdResponse(await firstValueFrom(findListStaffByIds));

    const staffMap = new Map(result.staffs.map((staff) => [staff.staffId, staff]));

    const formattedListNote = listNote.map((note) => ({
      ...note,
      creatorAvatarUrl: staffMap.get(note.creatorId)?.staffAvatarUrl,
    }));

    return makePaginationResponse(formattedListNote, page, pageSize, Number(count));
  }

  async createNote(platformId: number, data: CreateLeadNoteDto, creatorInfo: CreatorInfo) {
    if (!creatorInfo.creatorTitleIds) {
      throw new BaseException(Errors.NOTE.CREATOR_ERROR);
    }

    const isExistCate = await this.categoryRepository.checkCategoriesExistence(
      creatorInfo.creatorTitleIds,
      platformId,
      CategoryType.title,
    );
    if (!isExistCate) {
      throw new BaseException(Errors.CATEGORY.CATEGORY_NOT_FOUND);
    }

    const lead = await this.leadRepository.findById(platformId, data.leadId);

    if (!lead) {
      throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
    }

    return this.leadNoteRepository.create({
      data: {
        platformId,
        creatorId: creatorInfo.creatorId,
        creatorPhone: creatorInfo.creatorPhone,
        creatorName: creatorInfo.creatorName,
        leadId: data.leadId,
        creatorTitleId: creatorInfo.creatorTitleIds[0],
        note: data.note.trim(),
      },
    });
  }

  async updateNote(noteId: number, platformId: number, data: UpdateLeadNoteDto, creatorInfo: CreatorInfo) {
    const note = await this.leadNoteRepository.getNoteById(platformId, noteId);
    if (!note) {
      throw new BaseException(Errors.NOTE.NOTE_NOT_FOUND);
    }

    return this.leadNoteRepository.update(noteId, platformId, {
      note: data?.note?.trim() ?? note.note,
      creatorTitleId: creatorInfo.creatorTitleIds[0] ?? note.creatorTitleId,
    });
  }

  async deleteNote(id: number, platformId: number, creatorId: number) {
    const note = await this.leadNoteRepository.getNoteById(platformId, id);

    if (!note) {
      throw new BaseException(Errors.NOTE.NOTE_NOT_FOUND);
    }

    if (note.creatorId !== creatorId) {
      throw new BaseException(Errors.NOTE.CREATOR_ERROR);
    }

    return this.leadNoteRepository.deleteNote(id, platformId);
  }
}
