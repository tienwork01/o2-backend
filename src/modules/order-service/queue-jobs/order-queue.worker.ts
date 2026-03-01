import { Injectable, OnModuleInit } from '@nestjs/common';
import { OrderQueueJobsService } from './order-queue-jobs.service';
import { OrderService } from '../orders/services';

@Injectable()
export class OrderQueueWorkerService implements OnModuleInit {
  constructor(
    private readonly queueJobsService: OrderQueueJobsService,
    private readonly orderService: OrderService,
  ) { }

  async onModuleInit() {
    if (process.env.ENABLE_QUEUE_JOBS === 'true') {
      this.startPolling();
    }
  }

  private async startPolling() {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      await this.processDueJobs();
      await new Promise((res) => setTimeout(res, 30000)); // wait 30s
    }
  }

  private async processDueJobs() {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const job = await this.queueJobsService.dequeue();

      if (!job) break; // no more due jobs

      try {
        switch (job.type) {
          case 'prepareElectronicInvoice':
            await this.orderService.prepareElectronicInvoice(job.platformId, job.orderId);
            break;
          // case 'checkAndCreateServiceWallets':
          //   await this.orderService.checkAndCreateServiceWallets(job.platformId, job.orderId, job.payload);
          //   break;
          default:
            throw new Error(`Unknown job type: ${job.type}`);
        }

        await this.queueJobsService.markComplete(job.id);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('Job failed', err);
        await this.queueJobsService.markFailed(job.id);
      }
    }
  }
}
