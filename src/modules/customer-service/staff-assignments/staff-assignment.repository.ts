import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';

type CreateStaffAssignment = {
  staffId: number;
  staffName: string;
  staffPhone: string;
  staffTitleId: number;
  customerId: number;
  platformId: number;
};

@Injectable()
export class StaffAssignmentRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async create(data: CreateStaffAssignment[]) {
    return this.txHost.tx.customerServiceStaffAssignment.createMany({
      data,
    });
  }

  async enableExistedStaffs(data: CreateStaffAssignment[]) {
    return this.txHost.tx.customerServiceStaffAssignment.updateMany({
      where: {
        staffId: { in: data.map((d) => d.staffId) },
        customerId: data[0].customerId,
        platformId: data[0].platformId,
      },
      data: {
        isActive: true,
      },
    });
  }

  async findByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.customerServiceStaffAssignment.findMany({
      where: {
        platformId,
        customerId,
      },
    });
  }

  async findExistedByCustomerId(platformId: number, customerId: number) {
    return this.prismaService.customerServiceStaffAssignment.findMany({
      where: {
        platformId,
        customerId,
        isActive: false,
      },
    });
  }

  async deleteByStaffIds(platformId: number, customerId: number, staffIds: number[]) {
    return this.txHost.tx.customerServiceStaffAssignment.updateMany({
      where: {
        platformId,
        customerId,
        staffId: { in: staffIds },
      },
      data: {
        isActive: false,
      },
    });
  }

  async findAll(platformId: number, filter: { staffIds: number[] }) {
    const staffAssignments = await this.prismaService.customerServiceStaffAssignment.findMany({
      where: { platformId, staffId: { in: filter.staffIds } },
    });

    return staffAssignments;
  }
}
