import { Injectable } from '@nestjs/common';

import { GuardianRepository } from './guardian.repository';
import { CreateGuardianParams } from './dtos/create-guardian.dto';

@Injectable()
export class GuardianService {
  constructor(private readonly guardianRepository: GuardianRepository) { }

  async create(customerId: number, data: CreateGuardianParams) {
    return this.guardianRepository.create({
      customer: {
        connect: {
          id: customerId,
        },
      },
      name: data.guardianName,
      phone: data.guardianPhone,
      address: data.guardianAddress,
    });
  }

  async update(customerId: number, data: CreateGuardianParams) {
    const guardian = await this.guardianRepository.findByCustomerId(customerId);

    if (!guardian) {
      return this.create(customerId, data);
    }

    return this.guardianRepository.update(guardian.id, {
      name: data.guardianName,
      phone: data.guardianPhone,
      address: data.guardianAddress,
    });
  }
}
