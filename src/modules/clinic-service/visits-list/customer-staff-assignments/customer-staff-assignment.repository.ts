import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

type UpdateCustomerStaffAssignmentParams = {
  staffId: number;
  staffName: string;
  staffPhone: string;
  staffTitleId?: number | null;
};

@Injectable()
export class CustomerStaffAssignmentRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async updateCustomerStaffAssignment(
    platformId: number,
    customerId: number,
    data: UpdateCustomerStaffAssignmentParams[],
  ) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.clinicServiceCustomerStaffAssignment.deleteMany({
        where: {
          platformId,
          customerId,
        },
      });

      await tx.clinicServiceCustomerStaffAssignment.createMany({
        data: data.map((item) => ({
          platformId,
          customerId,
          staffId: item.staffId,
          staffName: item.staffName,
          staffPhone: item.staffPhone,
          staffTitleId: item.staffTitleId,
        })),
      });
    });
  }
}
