import { GetUserDto } from '@n-dtos';
import { Injectable } from '@nestjs/common';
import { CapacityHistoryOptionsRepository } from './capacity-history-options.repository';

@Injectable()
export class CapacityHistoryOptionsService {
  constructor(
    private readonly capacityHistoryOptionsRepository: CapacityHistoryOptionsRepository,
  ) { }

  async findMany(platformId: number) {
    return this.capacityHistoryOptionsRepository.findActive(platformId);
  }

  async update(
    user: GetUserDto,
    timeFrameDays: number[],
  ) {
    await this.capacityHistoryOptionsRepository.deactivate(user.platformId);

    return this.capacityHistoryOptionsRepository.createMany(timeFrameDays.map((day) => ({
      platformId: user.platformId,
      timeFrameDay: day,
    })));
  }
}
