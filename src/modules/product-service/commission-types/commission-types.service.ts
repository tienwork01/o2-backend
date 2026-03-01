import { Injectable } from '@nestjs/common';
import { CommissionTypeRepository } from './commission-types.repository';

@Injectable()
export class CommissionTypeService {
  constructor(private readonly commissionTypeRepository: CommissionTypeRepository) { }

  async findAll(platformId: number) {
    return this.commissionTypeRepository.findAll(platformId);
  }
}
