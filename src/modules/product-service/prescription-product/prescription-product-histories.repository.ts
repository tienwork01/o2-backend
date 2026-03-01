import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class PrescriptionProductHistoriesRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async create(data: Prisma.ProductServicePrescriptionProductHistoryCreateInput) {
    return this.prismaService.productServicePrescriptionProductHistory.create({
      data,
    });
  }

  async findAll(prescriptionProductId: number) {
    return this.prismaService.productServicePrescriptionProductHistory.findMany({
      where: {
        prescriptionProductId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
