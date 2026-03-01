import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';

@Injectable()
export class RefreshTokensService {
  constructor(private readonly prisma: PrismaService) { }

  async create(data: { userId: number; value: string; platformId: number }) {
    const res = this.prisma.authServiceRefreshToken.create({ data });
    return res;
  }

  async findByUserId(userId: number) {
    return this.prisma.authServiceRefreshToken.findFirst({
      where: { userId },
    });
  }

  async updateByUserId(userId: number, data: { value: string }) {
    const refreshToken = await this.findByUserId(userId);
    return this.prisma.authServiceRefreshToken.update({
      data,
      where: { id: refreshToken.id },
    });
  }

  async findByValue(refreshTokenValue: string) {
    return this.prisma.authServiceRefreshToken.findFirst({
      where: { value: refreshTokenValue },
    });
  }

  async deleteByUserId(userId: number) {
    return this.prisma.authServiceRefreshToken.deleteMany({
      where: { userId },
    });
  }

  async deleteById(id: number) {
    return this.prisma.authServiceRefreshToken.delete({
      where: { id },
    });
  }
}
