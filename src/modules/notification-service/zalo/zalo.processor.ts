import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, OnModuleInit } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAME, ZALO_JOB_NAME } from '@n-constants';
import { logger } from '@n-utils';
import { ZaloService } from './zalo.service';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';

/**
 * Zalo notification processor
 * Processes jobs from ZALO queue and sends notifications via FNS service
 */
@Processor(QUEUE_NAME.ZALO)
export class ZaloProcessor extends WorkerHost implements OnModuleInit {
  private readonly loggerTerminal = new Logger('ZaloProcessor');
  private readonly logger = logger({
    infoFile: 'notification-zalo-info.log',
    errorFile: 'notification-zalo-error.log',
  });

  constructor(private readonly zaloService: ZaloService) {
    super();
  }

  async onModuleInit() {
    this.loggerTerminal.log(`ZaloProcessor initialized and ready to process jobs from queue: ${QUEUE_NAME.ZALO}`);
    this.logger.info(`ZaloProcessor initialized and ready to process jobs from queue: ${QUEUE_NAME.ZALO}`);
    this.loggerTerminal.log('Processor is listening for jobs...');
    this.logger.info('Processor is listening for jobs...');
  }

  async process(job: Job): Promise<any> {
    const startTime = Date.now();
    const jobName = job.name;
    const jobId = job.id;
    const jobData = job.data;
    const attemptNumber = job.attemptsMade + 1;

    this.loggerTerminal.log(`Processing Zalo job: ${jobName} (ID: ${jobId}, Attempt: ${attemptNumber})`);
    this.logger.info(`Processing Zalo job: ${jobName}`, {
      jobId,
      attemptNumber,
      jobData: this.sanitizeJobData(jobData)
    });

    try {
      // Validate job data
      this.validateJobData(jobName, jobData);

      // Extract notificationId and other data
      const { notificationId, ...data } = jobData;

      // Send Zalo notification
      await this.zaloService.sendZalo(jobName, notificationId, data);

      const processingTime = Date.now() - startTime;
      this.loggerTerminal.log(
        `Successfully processed Zalo job: ${jobName} (ID: ${jobId}) in ${processingTime}ms`
      );
      this.logger.info(`Successfully processed Zalo job: ${jobName}`, {
        jobId,
        notificationId,
        processingTime
      });

      return { success: true, processingTime };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;

      this.loggerTerminal.error(
        `Error processing Zalo job: ${jobName} (ID: ${jobId}, Attempt: ${attemptNumber})`,
        errorMessage,
        errorStack,
      );
      this.logger.error(
        `Error processing Zalo job: ${jobName}`,
        {
          jobId,
          attemptNumber,
          jobName,
          jobData: this.sanitizeJobData(jobData),
          error: errorMessage,
          stack: errorStack,
          processingTime,
        },
      );

      // Re-throw error to trigger BullMQ retry mechanism
      // BullMQ will handle retries based on queue configuration
      throw error;
    }
  }

  /**
   * Validate job data based on job name
   */
  private validateJobData(jobName: string, jobData: any): void {
    if (!jobData) {
      throw new BaseException(Errors.NOTIFICATION.FORMAT_BODY_TO_SEND_FAILED);
    }

    // Common required fields
    const requiredFields: Record<string, string[]> = {
      [ZALO_JOB_NAME.SEND_OTP]: ['phone', 'otpCode'],
      [ZALO_JOB_NAME.SEND_APPOINTMENT]: ['phone', 'date', 'customerName'],
      [ZALO_JOB_NAME.SEND_REMINDER_CHECKUP]: ['phone', 'customerName', 'date'],
      [ZALO_JOB_NAME.SEND_SIGNATURE_WARNING]: ['phone', 'date'],
    };

    const required = requiredFields[jobName];
    if (!required) {
      // Unknown job name, but don't fail - let the service handle it
      this.loggerTerminal.warn(`Unknown job name: ${jobName}, skipping validation`);
      return;
    }

    const missingFields = required.filter((field) => !jobData[field]);
    if (missingFields.length > 0) {
      throw new BaseException(
        Errors.NOTIFICATION.FORMAT_BODY_TO_SEND_FAILED,
        `Missing required fields: ${missingFields.join(', ')}`,
      );
    }

    // Validate phone number format (basic check)
    if (jobData.phone && typeof jobData.phone !== 'string') {
      throw new BaseException(Errors.NOTIFICATION.INVALID_PHONE_NUMBER);
    }
  }

  /**
   * Sanitize job data for logging (remove sensitive information)
   */
  private sanitizeJobData(jobData: any): any {
    if (!jobData) {
      return jobData;
    }

    const sanitized = { ...jobData };

    // Remove or mask sensitive data
    if (sanitized.otpCode) {
      sanitized.otpCode = '***';
    }

    return sanitized;
  }
}
