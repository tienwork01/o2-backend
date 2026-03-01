import { logger } from '@n-utils';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { CallStatus } from '@prisma/client';
import { Job } from 'bullmq';
import { CallLogRepository } from '../call-logs/call-log.repository';
import { CaresoftService } from './caresoft.service';

@Processor('update-record-caresoft')
export class UpdateRecordCaresoftProcessor extends WorkerHost {
  private readonly logger = logger({
    infoFile: 'caresoft-info.log',
    errorFile: 'caresoft-error.log',
  });

  constructor(
    private readonly caresoftService: CaresoftService,
    private readonly callLogRepository: CallLogRepository,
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
      if (logId) {
        const caresoftResponse = await this.caresoftService.getCallByCallId(referenceId);

        this.logger.info('Updated call log caresoftResponse: ', {
          caresoftResponse,
        });

        if (caresoftResponse && caresoftResponse.path === '') {
          await this.caresoftService.addToUpdateRecordQueue({
            type: 'update-record-caresoft',
            data: { logId, platformId, referenceId },
          });

          this.logger.info('Rescheduled job due to empty path', {
            jobId: job.id,
            logId,
            nextRunTime: new Date(Date.now() + 60000).toISOString(),
          });
        } else if (caresoftResponse && caresoftResponse.path) {
          const updateData = {
            record: caresoftResponse.path ?? null,
            ...(caresoftResponse.status === 'miss' && { status: CallStatus.FAILED }),
          };

          await this.callLogRepository.update(platformId, logId, updateData);

          this.logger.info('Updated call log', {
            jobId: job.id,
            logId,
            updatedData: updateData,
            caresoftResponse: {
              path: caresoftResponse.path,
              status: caresoftResponse.status,
            },
          });

          return updateData;
        } else {
          this.logger.info('No Caresoft response for referenceId', {
            jobId: job.id,
            logId,
            referenceId,
          });
        }
      } else {
        this.logger.warn('No logId provided', {
          jobId: job.id,
          input: { platformId, referenceId },
        });
      }

      return null;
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
