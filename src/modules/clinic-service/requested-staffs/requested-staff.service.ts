import { Injectable } from '@nestjs/common';
import { RequestedStaffRepository } from './requested-staff.repository';

@Injectable()
export class RequestedStaffService {
  constructor(private readonly requestedStaffRepository: RequestedStaffRepository) { }
}
