import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class GuardianRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async create(data: Prisma.CustomerServiceGuardianCreateInput) {
    return this.prismaService.customerServiceGuardian.create({
      data,
    });
  }

  async update(id: number, data: Prisma.CustomerServiceGuardianUpdateInput) {
    return this.prismaService.customerServiceGuardian.update({
      where: { id },
      data,
    });
  }

  async findByCustomerId(customerId: number) {
    return this.prismaService.customerServiceGuardian.findFirst({
      where: { customerId },
    });
  }
}
