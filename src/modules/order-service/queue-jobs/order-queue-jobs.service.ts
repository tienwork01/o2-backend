import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { QueueJobStatus } from '@prisma/client';

@Injectable()
export class OrderQueueJobsService {
  constructor(private readonly prisma: PrismaService) { }

  async enqueue(platformId: number, type: string, orderId: number, runAt: string, payload?: any) {
    const foundJob = await this.prisma.orderServiceQueueJob.findFirst({
      where: {
        platformId,
        type,
        orderId,
      },
    });
    if (foundJob) return;

    await this.prisma.orderServiceQueueJob.create({
      data: {
        platformId,
        type,
        orderId,
        payload: payload ? (typeof payload === 'string' ? JSON.parse(payload) : payload) : null,
        runAt: new Date(runAt),
      },
    });
  }

  async dequeue() {
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const job = await tx.orderServiceQueueJob.findFirst({
        where: {
          status: QueueJobStatus.PENDING,
          runAt: { lte: now },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (!job) return null;

      await tx.orderServiceQueueJob.update({
        where: { id: job.id },
        data: { status: 'PROCESSING' },
      });

      return job;
    });
  }

  async markComplete(jobId: number) {
    await this.prisma.orderServiceQueueJob.update({
      where: { id: jobId },
      data: { status: QueueJobStatus.COMPLETED },
    });
  }

  async markFailed(jobId: number) {
    await this.prisma.orderServiceQueueJob.update({
      where: { id: jobId },
      data: { status: QueueJobStatus.FAILED },
    });
  }
}
