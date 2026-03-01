import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { logger } from '@n-utils';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Prisma } from '@prisma/client';
import { Job } from 'bullmq';
import { CallLogRepository } from '../call-logs/call-log.repository';
import { ForceUpdateLogRepository } from '../force-update-logs/force-update-log.repository';
import { CaresoftService } from './caresoft.service';

@Processor('force-update-caresoft')
export class ForceUpdateCaresoftProcessor extends WorkerHost {
  private readonly logger = logger({
    infoFile: 'caresoft-info.log',
    errorFile: 'caresoft-error.log',
  });

  constructor(
    private readonly caresoftService: CaresoftService,
    private readonly callLogRepository: CallLogRepository,
    private readonly forceUpdateLogRepository: ForceUpdateLogRepository,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { platformId, logId, referenceId } = job.data;

    this.logger.info(`Processing job: ${job.id}`, {
      jobId: job.id,
      logId,
      input: { platformId, logId, referenceId },
    });

    try {
      const lastUpdate = await this.forceUpdateLogRepository.findOne();

      if (!lastUpdate.isProcessing) {
        throw new BaseException(Errors.CALL.FORCE_UPDATE_ERROR);
      }

      let caresoftResponse = null;
      if (logId) {
        caresoftResponse = await this.caresoftService.getCallByCallId(referenceId);
        if (caresoftResponse && caresoftResponse.path === '') {
          await this.caresoftService.addToForceUpdateQueue({
            type: 'force-update-caresoft',
            data: { logId, platformId, referenceId },
          });

          this.logger.info('Rescheduled job due to empty path', {
            jobId: job.id,
            logId,
            nextRunTime: new Date(Date.now() + 60000).toISOString(),
          });
        } else if (caresoftResponse && caresoftResponse.path) {
          await this.callLogRepository.update(platformId, logId, {
            referenceId: caresoftResponse.call_id,
            record: caresoftResponse.path ?? null,
          });

          this.logger.info('Updated call log', {
            jobId: job.id,
            logId,
            updatedData: {
              referenceId: caresoftResponse.call_id,
              record: caresoftResponse.path,
            },
          });
        }
      }

      const { processedLogs, totalLogs } = lastUpdate;
      const newProcessedLogs = processedLogs + 1;

      const newUpdate: Prisma.CallServiceForceUpdateLogUncheckedUpdateInput = {
        processedLogs: newProcessedLogs,
        isProcessing: newProcessedLogs < totalLogs,
      };

      const updatedLog = await this.forceUpdateLogRepository.update({
        data: newUpdate,
        where: {
          id: lastUpdate.id,
        },
      });

      this.logger.info('Job completed successfully', {
        jobId: job.id,
        logId,
        output: {
          updatedLog,
          caresoftResponse: caresoftResponse ? {
            call_id: caresoftResponse.call_id,
            path: caresoftResponse.path,
          } : null,
        },
      });

      return updatedLog;
    } catch (error) {
      this.logger.error('Job processing failed', {
        jobId: job.id,
        logId,
        error: error.message,
        stack: error.stack,
      });
      throw error;
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    const {
      id, name, queueName, finishedOn, returnvalue,
    } = job;
    const completionTime = finishedOn ? new Date(finishedOn).toISOString() : '';

    this.logger.info('Job completed', {
      jobId: id,
      name,
      queueName,
      completionTime,
      result: returnvalue,
    });
  }

  @OnWorkerEvent('progress')
  onProgress(job: Job) {
    const { id, name, progress } = job;
    this.logger.info('Job progress update', {
      jobId: id,
      name,
      progress,
    });
  }

  @OnWorkerEvent('active')
  onQueueActive(job: Job) {
    const { id, name } = job;
    this.logger.info('Job started', {
      jobId: id,
      name,
    });
  }

  @OnWorkerEvent('failed')
  onQueueFailed(job: Job, err: any) {
    this.logger.error('Job failed', {
      jobId: job.id,
      name: job.name,
      error: err.message,
      stack: err.stack,
    });
  }

  @OnWorkerEvent('error')
  onQueueError(err: any) {
    this.logger.error('Queue error', {
      error: err.message,
      stack: err.stack,
    });
  }
}
