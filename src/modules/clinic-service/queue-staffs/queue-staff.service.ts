import { Injectable } from '@nestjs/common';
import { makePaginationResponse } from '@n-utils';
import { QueueStaffRepository } from './queue-staff.repository';
import { FilterOptionStaffParams } from './dto/filter-option-staff.dto';
import { FilterQueueStaffParams } from './dto/filter-queue-staff.dto';
import { UpdateIsReceivingQueueStaffParams, UpdateIsWorkingQueueStaffParams } from './dto/update-queue-staff.dto';

@Injectable()
export class QueueStaffService {
  constructor(private readonly queueStaffRepository: QueueStaffRepository) { }

  async getStaffByBranchAndTitle(platformId: number, filter: FilterOptionStaffParams) {
    const data = await this.queueStaffRepository.getByBranchAndTitle(platformId, filter);
    const total = await this.queueStaffRepository.countByBranchAndTitle(platformId, filter);

    return makePaginationResponse(data, filter.page, filter.pageSize, total[0]?._count ?? 0);
  }

  async getStaffByQueueAndName(platformId: number, filter: FilterQueueStaffParams) {
    const data = await this.queueStaffRepository.getByQueueAndName(platformId, filter);
    const count = await this.queueStaffRepository.countByQueueAndName(platformId, filter);

    return makePaginationResponse(data, filter.page, filter.pageSize, count);
  }

  async updateIsReceiving(platformId: number, staffId: number, data: UpdateIsReceivingQueueStaffParams) {
    const { isReceiving } = data;
    await this.queueStaffRepository.updateIsReceiving(platformId, staffId, data);
    return { isReceiving };
  }

  async updateIsWorking(platformId: number, staffId: number, data: UpdateIsWorkingQueueStaffParams) {
    const { isWorking } = data;
    await this.queueStaffRepository.updateIsWorking(platformId, staffId, data);
    return { isWorking };
  }

  async getOne(platformId: number, staffId: number, branchId: number) {
    return this.queueStaffRepository.getByStaffId(platformId, staffId, branchId);
  }
}
