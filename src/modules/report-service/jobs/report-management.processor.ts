import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import moment from 'moment-timezone';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { ReportManagementScriptRepository } from './report-management-script.repository';

@Processor('report-management-job')
export class ReportManagementProcessor extends WorkerHost {
  constructor(private readonly reportManagementScriptRepository: ReportManagementScriptRepository) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { startDay, endDay } = job.data;

    const start = moment.tz(startDay, TIMEZONE_VN).startOf('day').toDate();
    const end = moment.tz(endDay, TIMEZONE_VN).endOf('day').toDate();

    switch (job.name) {
      case 'contactChannelReport':
        await this.reportManagementScriptRepository.reportContactChannel(start, end);
        break;
      case 'companySourceReport':
        await this.reportManagementScriptRepository.reportCompanySource(start, end);
        break;
      default:
        break;
    }
  }
}
