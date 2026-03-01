import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { CallResultRepository } from './call-result.repository';
import { CreateCallResultParams } from './dto/create-call-result.dto';
import { FilterCallResultParams } from './dto/filter-call-result.dto';
import { UpdateCallResultParams } from './dto/update-call-result.dto';

@Injectable()
export class CallResultService {
  constructor(private readonly callResultRepository: CallResultRepository) { }

  async create(platformId: number, data: CreateCallResultParams) {
    const callResults = await this.callResultRepository.findByName(platformId, data.name, true);

    if (callResults.length > 0) {
      throw new BaseException(Errors.CALL.CALL_EXISTED);
    }

    return this.callResultRepository.create({ ...data, platformId });
  }

  async findAll(platformId: number, filter: FilterCallResultParams) {
    const { page, pageSize } = filter;
    const data = await this.callResultRepository.findAll(
      platformId,
      filter,
    );

    const count = await this.callResultRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async update(platformId: number, id: number, data: UpdateCallResultParams) {
    const callResult = await this.callResultRepository.findOne(platformId, id, true);
    if (!callResult) {
      throw new BaseException(Errors.CALL.CALL_NOT_FOUND);
    }

    if (data.name !== callResult.name) {
      const callResults = await this.callResultRepository.findByName(platformId, data.name, true);
      if (callResults.length > 0 && callResults.some((result) => result.name === data.name && result.id !== id)) {
        throw new BaseException(Errors.CALL.CALL_EXISTED);
      }
    }

    return this.callResultRepository.update(platformId, id, data);
  }
}
