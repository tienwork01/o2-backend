import { Injectable } from '@nestjs/common';
import { VipTypeRepository } from './vip-types.repository';

@Injectable()
export class VipTypeService {
  constructor(
    private readonly vipTypeRepository: VipTypeRepository,
  ) { }

  async findAll(platformId: number) {
    return this.vipTypeRepository.findAll(platformId);
  }
}
