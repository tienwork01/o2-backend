import { redisTopics } from '@n-constants/redis-topic.constant';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { Controller } from '@nestjs/common';
import {
  EventPattern, Payload, Transport,
} from '@nestjs/microservices';
import { VisitEventPayload } from './dto/event.dto';
import { ListVisitsService } from './list-visits.service';

@Controller()
export class ListVisitSubscriber {
  constructor(
    private readonly etsService: EventTrackerService,
    private readonly listVisitsService: ListVisitsService,
  ) { }

  @EventPattern(redisTopics.UPSERT_VISIT, Transport.REDIS)
  async upsertVisitConsumer(@Payload() { action, data }: VisitEventPayload) {
    try {
      if (action === 'CREATE') {
        if (data?.customerId) {
          const staffs = await this.listVisitsService.getStaffAssignmentByCustomerId(1, data.customerId);
          if (staffs?.length > 0) {
            data.staffAssignments = staffs.map((s) => ({
              id: s.staffId,
              name: s.staffName,
              titleId: s.staffTitleId,
            }));
          }
        }
      }

      if (action === 'UPDATE' && !data?.staffAssignments?.length) {
        delete data.staffAssignments;
      }

      if (data?.staffAssignments?.length) {
        data.staffAssignments = data.staffAssignments.filter((s) => s.id > 0);
      }

      if (action === 'UPDATE' && !data?.nurses?.length) {
        delete data.nurses;
      }

      await this.listVisitsService.createOrUpdate(data);
    } catch (error) {
      await this.etsService.receiveProblemEvent({
        eventObjectKey: 'upsertVisitConsumer',
        message: error.message,
        fromService: 'clinic-service',
      });
    }
  }
}
