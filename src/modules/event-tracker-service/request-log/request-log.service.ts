import { Injectable } from '@nestjs/common';
import { RequestLogRepository } from './request-log.repository';
import { CreateRequestLogParams } from './dtos/create-request-log.dto';

@Injectable()
export class RequestLogService {
  constructor(private readonly requestLogRepository: RequestLogRepository) { }

  async createRequestLog(params: CreateRequestLogParams) {
    return this.requestLogRepository.createRequestLog(params);
  }
}
