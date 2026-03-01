import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { UpdatePlatformDto } from './dto/update-platform.dto';

@Injectable()
export class PlatformRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(platformId: number) {
    return this.prisma.authServicePlatform.findUnique({
      where: {
        id: platformId,
      },
    });
  }

  async updatePlatform(platformId: number, data: UpdatePlatformDto) {
    return this.prisma.authServicePlatform.update({
      where: {
        id: platformId,
      },
      data,
    });
  }
}
