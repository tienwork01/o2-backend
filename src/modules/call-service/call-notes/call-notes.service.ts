import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { firstValueFrom } from 'rxjs';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterNoteParams } from './dtos/filter-note.dto';
import { CallNoteRepository } from './call-notes.repository';
import { CreateNoteParams } from './dtos/create-note.dto';

@Injectable()
export class CallNoteService implements OnModuleInit {
  private customerClient;

  constructor(
    private readonly callNoteRepository: CallNoteRepository,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
  }

  async getListNote(platformId: number, filter: FilterNoteParams) {
    const {
      page, pageSize,
    } = filter;
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const count = await this.callNoteRepository.count(platformId, filter);
    const listNote = await this.callNoteRepository.getListNote(platformId, offset, limit, filter);

    return {
      page,
      pageSize: limit,
      totalPage: Math.ceil(count / limit),
      count,
      items: listNote,
    };
  }

  async createNote(platformId: number, data: CreateNoteParams, creatorInfo: CreatorInfo) {
    const findCustomerByIdBody = new FindCustomerByIdRequest({
      platformId,
      customerId: data.customerId,
    });

    const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

    const customer = new FindCustomerByIdResponse(
      await firstValueFrom(findCustomerById),
    );

    if (!customer) {
      throw new BaseException(Errors.CALL.CUSTOMER_NOT_FOUND);
    }

    return this.callNoteRepository.create({
      platformId,
      creatorId: creatorInfo.creatorId,
      creatorName: creatorInfo.creatorName,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      note: data.note.trim(),
      ...(data.resultId && { resultId: data.resultId }),
    });
  }

  async deleteNote(id: number, platformId: number) {
    const note = await this.callNoteRepository.getNoteById(platformId, id);

    if (!note) {
      throw new BaseException(Errors.NOTE.NOTE_NOT_FOUND);
    }

    if (note.callLogId) {
      throw new BaseException(Errors.CALL.NOTE_NOT_ALLOW_TO_DELETE);
    }

    return this.callNoteRepository.deleteNote(platformId, id);
  }
}
