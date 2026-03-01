import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { SortOrder } from '@n-constants';

@Injectable()
export class ForceUpdateLogRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  findOne() {
    return this.prismaService.callServiceForceUpdateLog.findFirst({
      orderBy: {
        createdAt: SortOrder.DESC,
      },
    });
  }

  create(data: Prisma.CallServiceForceUpdateLogCreateInput) {
    return this.prismaService.callServiceForceUpdateLog.create({
      data,
    });
  }

  update(args: Prisma.CallServiceForceUpdateLogUpdateArgs) {
    return this.prismaService.callServiceForceUpdateLog.update(args);
  }
}
