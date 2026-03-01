import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class RequestLogRepository {
  constructor(private readonly prismaService: PrismaService) { }

  createRequestLog(data: Prisma.EventTrackerServiceRequestLogCreateInput) {
    return this.prismaService.eventTrackerServiceRequestLog.create({
      data,
    });
  }
}
