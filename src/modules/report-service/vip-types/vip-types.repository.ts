import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class VipTypeRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async findAll(platformId: number) {
    return this.prismaService.reportServiceVipServiceType.findMany({ where: { platformId } });
  }
}
