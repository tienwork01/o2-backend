import { QUEUE_NAME } from '@n-constants';
import { logger } from '@n-utils';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrescriptionsService } from './prescriptions/prescriptions.service';

@Processor(QUEUE_NAME.INTEGRATION)
export class IntegrationProcessor extends WorkerHost {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly prescriptionsService: PrescriptionsService,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    const {
      platformId, visitId, customerId, diagnosis, advice, appointmentDate,
    } = job.data;

    try {
      switch (job.name) {
        case 'createPrescription':
          await this.prescriptionsService.create(platformId, visitId, customerId);
          this.logger.info(`Created integrated prescription successfully! customer ID: ${customerId}, visit ID: ${visitId}`);
          break;
        case 'updatePrescriptionMedicalInfo':
          await this.prescriptionsService.updateMedicalInfo(platformId, visitId, diagnosis);
          break;
        case 'updatePrescriptionAppointmentInfo':
          await this.prescriptionsService.updateAppointmentInfo(platformId, visitId, appointmentDate, advice);
          break;
        case 'updatePrescriptionCustomerInfo':
          await this.prescriptionsService.updateCustomerInfo(platformId, customerId);
          break;
        case 'updatePrescriptionItems':
          await this.prescriptionsService.updatePrescriptionItems(platformId, visitId);
          break;
        default:
          break;
      }
    } catch (e) {
      this.logger.error(`Error: ${e}`);
      this.logger.error(`Error with input: ${JSON.stringify(job)}`);
    }
  }
}
