import { logger } from '@n-utils';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ReportJobService } from './report-job.service';
import { ReportJob } from './report.job';
import { Logger } from '@nestjs/common';

@Processor('update-report')
export class UpdateReportProcessor extends WorkerHost {
  private readonly loggerTerminal = new Logger(UpdateReportProcessor.name);

  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly reportJobService: ReportJobService,
    private readonly reportJob: ReportJob,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    const {
      platformId,
      orderCode,
      customerId,
      visitId,
      serviceUsageId,
      startDay,
      endDay,
      diagnosis,
      symptom,
    } = job.data;

    try {
      switch (job.name) {
        case 'updateCommissionRevenueConsultant':
          await this.reportJobService.updateCommissionRevenueConsultant(platformId, orderCode);
          break;
        case 'updateStaffOrderCommission':
          await this.reportJobService.updateStaffOrderCommission(platformId, orderCode);
          break;
        case 'updateFirstOrderCommission':
          await this.reportJobService.updateFirstOrderCommission(platformId, customerId);
          break;
        case 'updateServiceUsageReport':
          await this.reportJobService.updateServiceUsageReport(platformId, serviceUsageId);
          break;
        case 'updateCommissionRevenueConsultantByVisitId':
          await this.reportJobService.updateCommissionRevenueConsultantByVisitId(platformId, visitId);
          break;
        case 'createDiagnosisAndSymptomLog':
          await this.reportJobService.createDiagnosisAndSymptomLog(platformId, visitId, diagnosis, symptom);
          break;
        case 'reportServiceWarehouseInventoryBarcode':
          await this.reportJob.reportServiceWarehouseInventoryBarcode(new Date(startDay), new Date(endDay));
          break;
        default:
          break;
      }
      this.loggerTerminal.log('Job update report completed', {
        jobId: job.id,
        name: job.name,
      });
    } catch (error) {
      this.loggerTerminal.error('Job update report processing failed', {
        jobId: job.id,
        name: job.name,
        error: error.message,
        stack: error.stack,
      });
      this.logger.error('Job update report processing failed', {
        jobId: job.id,
        data: {
          platformId,
          orderCode,
        },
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

    this.logger.info('Job update report completed', {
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
    this.logger.info('Job update report progress update', {
      jobId: id,
      name,
      progress,
    });
  }

  @OnWorkerEvent('active')
  onQueueActive(job: Job) {
    const { id, name } = job;
    this.logger.info('Job update report started', {
      jobId: id,
      name,
    });
  }

  @OnWorkerEvent('failed')
  onQueueFailed(job: Job, err: any) {
    this.logger.error('Job update report failed', {
      jobId: job.id,
      name: job.name,
      error: err.message,
      stack: err.stack,
    });
  }

  @OnWorkerEvent('error')
  onQueueError(err: any) {
    this.logger.error('Queue update report error', {
      error: err.message,
      stack: err.stack,
    });
  }
}
