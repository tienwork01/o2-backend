import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { EVENT_TRACKER_SERVICE_QUEUE, QUEUE_JOB_TYPES } from '../common/constant';
import { Service } from './dto/event-tracker.service.dto';
import { EventTrackerService } from './event-tracker.service';

const EVENT_TYPE_SEND_TO_MONITOR_MODULES: Record<Service.EventType, boolean> = {
  UNKNOWN_EXCEPTION: true,
};

@Processor(EVENT_TRACKER_SERVICE_QUEUE)
export class EventTrackerProcessor extends WorkerHost {
  constructor(
    private readonly eventTrackerService: EventTrackerService,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { type, payload } = job.data;
    if (!type || !payload) {
      throw new Error('Invalid payload, missing type or payload');
    }

    switch (type) {
      case QUEUE_JOB_TYPES.NOTIFY_NEW_PROBLEM_EVENT:
        return this.processNewProblemEvent(job);
      default:
        return null;
    }
  }

  async processNewProblemEvent(job: Job): Promise<any> {
    const { payload } = job.data;
    const { problemEvent } = payload;

    if (!problemEvent) {
      throw new Error('Invalid payload, missing problemEvent');
    }

    if (EVENT_TYPE_SEND_TO_MONITOR_MODULES[problemEvent.eventType]) {
      return this.eventTrackerService.sendProblemEventToMonitorModules(problemEvent);
    }

    return null;
  }
}
