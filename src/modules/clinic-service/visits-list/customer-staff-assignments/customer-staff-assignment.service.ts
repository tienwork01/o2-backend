import { Injectable } from '@nestjs/common';
import { CustomerStaffAssignmentRepository } from './customer-staff-assignment.repository';

@Injectable()
export class CustomerStaffAssignmentService {
  constructor(
    private readonly customerStaffAssignmentRepository: CustomerStaffAssignmentRepository,
  ) { }

  async updateCustomerStaffAssignment(
    platformId: number,
    customerId: number,
    data: {
      staffId: number;
      staffName: string;
      staffPhone: string;
      staffTitleId?: number | null;
    }[],
  ) {
    return this.customerStaffAssignmentRepository.updateCustomerStaffAssignment(
      platformId,
      customerId,
      data,
    );
  }
}
