import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';

@Injectable()
export class MobileRefreshTokensService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async create(data: { customerId: number; value: string; platformId: number }) {
    const res = this.prisma.customerServiceRefreshToken.create({ data });
    return res;
  }

  async findByCustomerId(customerId: number) {
    return this.prisma.customerServiceRefreshToken.findFirst({
      where: { customerId },
    });
  }

  async updateByCustomerId(customerId: number, data: { value: string }) {
    const refreshToken = await this.findByCustomerId(customerId);
    return this.txHost.tx.customerServiceRefreshToken.update({
      data,
      where: { id: refreshToken.id },
    });
  }

  async findByValue(refreshTokenValue: string) {
    return this.txHost.tx.customerServiceRefreshToken.findFirst({
      where: { value: refreshTokenValue },
    });
  }

  async deleteByCustomerId(customerId: number) {
    return this.txHost.tx.customerServiceRefreshToken.deleteMany({
      where: { customerId },
    });
  }

  async deleteById(id: number) {
    return this.txHost.tx.customerServiceRefreshToken.delete({
      where: { id },
    });
  }
}
