import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QUEUE_NAME } from '@n-constants';
import { Injectable } from '@nestjs/common';
import { CallTaskScheduler } from './call-task.scheduler';

@Injectable()
@Processor(QUEUE_NAME.CREATE_CALL_TASK)
export class CallTaskProcessor extends WorkerHost {
  constructor(private readonly scheduler: CallTaskScheduler) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { name, data } = job;
    const { deadline, numberOfDays } = data as { deadline: Date; numberOfDays?: '1 days' | '7 days' | '14 days' | '1 month' | '2 months' };

    switch (name) {
      case 'createFollowUpAppointments':
        return this.scheduler.createFollowUpAppointments();
      case 'deleteExistingAppointments':
        return this.scheduler.deleteExistingAppointments();
      case 'refreshMaterializedView':
        return this.scheduler.refreshMaterializedView();
      case 'newCustomerTelesales':
        return this.scheduler.newCustomerTelesales(new Date(deadline));
      case 'cancelNewCustomerAppointment':
        return this.scheduler.cancelNewCustomerAppointment(new Date(deadline));
      case 'newCustomerNoShow':
        return this.scheduler.newCustomerNoShow(new Date(deadline));
      case 'lateAndNoMedicine':
        return this.scheduler.lateAndNoMedicine(numberOfDays as any, new Date(deadline));
      case 'lateAndHasMedicine':
        return this.scheduler.lateAndHasMedicine(numberOfDays as any, new Date(deadline));
      case 'late':
        return this.scheduler.late(new Date(deadline));
      case 'reminderFollowUpCallHasMedicine':
        return this.scheduler.reminderFollowUpCallHasMedicine(new Date(deadline));
      case 'reminderFollowUpCallNoMedicine':
        return this.scheduler.reminderFollowUpCallNoMedicine(new Date(deadline));
      case 'vipCustomerAfter2Days':
        return this.scheduler.vipCustomerAfter2Days(new Date(deadline));
      case 'newCustomerAfter1Day':
        return this.scheduler.newCustomerAfter1Day(new Date(deadline));
      case 'checkCallTasksForToday':
        return this.scheduler.checkCallTasksForToday(new Date(deadline));
      default:
        return undefined;
    }
  }
}


