import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { ClinicServiceQueueType, Prisma } from '@prisma/client';
import { CreateQueueTypeParams } from './dto/create-queue-type.dto';
import { FilterQueueTypeDto } from './dto/filter-queue-type.dto';
import { UpdateQueueTypeParams } from './dto/update-queue-type.dto';
import { QueueTypeRepository } from './queue-type.repository';

@Injectable()
export class QueueTypeService {
  constructor(private readonly queueTypeRepository: QueueTypeRepository) { }

  async findAll(platformId: number, filter: FilterQueueTypeDto) {
    const { page, pageSize } = filter;
    const data = await this.queueTypeRepository.findAll(
      platformId,
      filter,
    );

    const { count } = await this.queueTypeRepository.count(
      platformId,
      filter,
    );

    return makePaginationResponse(data, page, pageSize, Number(count));
  }

  async getById(platformId: number, id: number) {
    return this.queueTypeRepository.getById(platformId, id);
  }

  async findQueueByBranchForCoordinator(platformId: number, branchId: number) {
    return this.queueTypeRepository.findQueueByBranchForCoordinator(platformId, branchId);
  }

  async createQueueType(data: CreateQueueTypeParams, platformId: number): Promise<ClinicServiceQueueType> {
    const newData = {
      ...data,
      platformId,
      // todo: fix index
      index: 1,
    } as Prisma.ClinicServiceQueueTypeUncheckedCreateInput;

    const checkByName = await this.queueTypeRepository.getByName(platformId, data.name);
    if (checkByName) throw new BaseException(Errors.CLINIC.QUEUE_TYPE_EXISTED);

    return this.queueTypeRepository.createQueueType(newData);
  }

  async updateQueueType(platformId: number, id: number, data: UpdateQueueTypeParams): Promise<ClinicServiceQueueType> {
    const existQueueType = await this.queueTypeRepository.getById(platformId, id);

    if (!existQueueType) throw new BaseException(Errors.CLINIC.QUEUE_TYPE_NOT_FOUND);

    if (data.name && data.name !== existQueueType.name) {
      const checkByName = await this.queueTypeRepository.getByName(platformId, data.name);
      if (checkByName) throw new BaseException(Errors.CLINIC.QUEUE_TYPE_EXISTED);
    }

    return this.queueTypeRepository.updateQueueType(platformId, id, data);
  }

  async getByName(platformId: number, name: string) {
    return this.queueTypeRepository.getByName(platformId, name);
  }
}
