import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { ClinicServicePrioritizedCheckupCount, Prisma } from '@prisma/client';
import { CheckupCountRepository } from './checkup-count.repository';
import { CreateCheckupCountDto } from './dto/create-checkup-count.dto';
import { FilterCheckupCountParams } from './dto/filter-checkup-count.dto';
import { UpdateCheckupCountDto } from './dto/update-checkup-count.dto';

@Injectable()
export class CheckupCountService {
  constructor(private readonly checkupCountRepository: CheckupCountRepository) { }

  async findAll(platformId: number, filter: FilterCheckupCountParams) {
    const { page, pageSize, isGetAll } = filter;
    const data = await this.checkupCountRepository.findAll(
      platformId,
      filter,
    );

    if (!isGetAll) {
      const { count } = await this.checkupCountRepository.count(
        platformId,
        filter,
      );
      return makePaginationResponse(data, page, pageSize, Number(count));
    }

    return makePaginationResponse(data, COMMON_CONSTANT.DEFAULT_PAGE, data.length, data.length);
  }

  async getById(platformId: number, id: number) {
    return this.checkupCountRepository.getById(platformId, id);
  }

  async create(data: CreateCheckupCountDto, platformId: number): Promise<ClinicServicePrioritizedCheckupCount> {
    const newData = {
      ...data,
      platformId,
    } as Prisma.ClinicServicePrioritizedCheckupCountUncheckedCreateInput;

    const checkByCount = await this.checkupCountRepository.getByCount(platformId, data.prioritizedCheckupCount, data.branchId);
    if (checkByCount) throw new BaseException(Errors.CLINIC.PRIORITIZED_CHECKUP_COUNT_EXISTED);

    return this.checkupCountRepository.create(newData);
  }

  async update(platformId: number, id: number, data: UpdateCheckupCountDto): Promise<ClinicServicePrioritizedCheckupCount> {
    const existCheckupCount = await this.checkupCountRepository.getById(platformId, id);
    if (!existCheckupCount) throw new BaseException(Errors.CLINIC.CHECKUP_COUNT_NOT_FOUND);

    const checkByCount = await this.checkupCountRepository.getByCount(
      platformId,
      data.prioritizedCheckupCount ?? existCheckupCount.prioritizedCheckupCount,
      data.branchId ?? existCheckupCount.branchId,
    );

    if (checkByCount && checkByCount?.id !== id) {
      throw new BaseException(Errors.CLINIC.PRIORITIZED_CHECKUP_COUNT_EXISTED);
    }

    return this.checkupCountRepository.update(platformId, id, data);
  }
}
