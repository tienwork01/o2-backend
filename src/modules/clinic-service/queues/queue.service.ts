import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { CreateQueueDto } from './dto/create-queue.dto';
import { type FilterQueueParams } from './dto/filter-queue.dto';
import { UpdateQueueDto } from './dto/update-queue.dto';
import { QueueRepository } from './queue.repository';

@Injectable()
export class QueueService {
  constructor(private readonly queueRepository: QueueRepository) { }

  async findAll(platformId: number, filter: FilterQueueParams) {
    const { page, pageSize, isGetAll } = filter;
    const data = await this.queueRepository.findAll(
      platformId,
      filter,
    );

    const dataWithRules = data.map((item: any) => {
      if (item?.queueRules === null || item?.queueRules === undefined) {
        const { queueRules, ...rest } = item;
        return rest;
      }
      return item;
    });

    if (!isGetAll) {
      const { count } = await this.queueRepository.count(
        platformId,
        filter,
      );
      return makePaginationResponse(dataWithRules, page, pageSize, Number(count));
    }

    return makePaginationResponse(dataWithRules, COMMON_CONSTANT.DEFAULT_PAGE, dataWithRules.length, dataWithRules.length);
  }

  async getById(platformId: number, id: number) {
    return this.queueRepository.getByIdWithStaff(platformId, id);
  }

  async createQueue(createQueueDto: CreateQueueDto, platformId: number): Promise<Prisma.ClinicServiceQueueGetPayload<{}>> {
    const {
      name, branchId, typeId, queueStaffs, averageReceptionTimeWithExam, averageReceptionTimeWithoutExam, maxWaitingTime, rules,
    } = createQueueDto;

    const checkExistence = await this.queueRepository.getByNameAndBranch(platformId, name, branchId);

    if (checkExistence) {
      throw new BaseException(Errors.CLINIC.QUEUE_EXISTED);
    }

    const newData = {
      platformId,
      // todo: fix index
      index: 1,
      name,
      branchId,
      typeId,
      maxWaitingTime,
      averageReceptionTimeWithExam,
      averageReceptionTimeWithoutExam,
      queueRules: rules && rules.length > 0 ? (rules as unknown as Prisma.JsonValue) : null,
    } as Prisma.ClinicServiceQueueUncheckedCreateInput;

    return this.queueRepository.createQueue(newData, queueStaffs);
  }

  async updateQueue(platformId: number, id: number, data: UpdateQueueDto): Promise<Prisma.ClinicServiceQueueGetPayload<{}>> {
    const {
      name, branchId, typeId, isDefault, isActive, queueStaffs, averageReceptionTimeWithExam, averageReceptionTimeWithoutExam, maxWaitingTime, rules,
    } = data;
    const existQueue = await this.queueRepository.getByIdAllCondition(platformId, id);

    if (!existQueue) throw new BaseException(Errors.CLINIC.QUEUE_NOT_FOUND);

    if (name && name !== existQueue.name) {
      const checkName = await this.queueRepository.getByNameAndBranch(platformId, name, existQueue.branchId);

      if (checkName) {
        throw new BaseException(Errors.CLINIC.QUEUE_EXISTED);
      }
    }

    const updateData = {
      name,
      branchId,
      typeId,
      isDefault,
      isActive,
      maxWaitingTime,
      averageReceptionTimeWithExam,
      averageReceptionTimeWithoutExam,
      ...(typeof rules !== 'undefined' && {
        queueRules: (rules ?? []) as unknown as Prisma.JsonValue,
      }),
    } as Prisma.ClinicServiceQueueUncheckedUpdateWithoutQueueStaffsInput;

    return this.queueRepository.updateQueue(platformId, id, updateData, queueStaffs);
  }
}
