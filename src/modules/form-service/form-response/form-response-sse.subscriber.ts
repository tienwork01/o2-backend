import { redisTopics } from '@n-constants/redis-topic.constant';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { Controller } from '@nestjs/common';
import {
  EventPattern, Payload, Transport,
} from '@nestjs/microservices';
import { PharmacistFormUpdateSseEventPayload } from './dto/sse-event.dto';
import { SseConnectionService } from './sse-connection.service';

@Controller()
export class FormResponseSseSubscriber {
  constructor(
    private readonly sseConnectionService: SseConnectionService,
    private readonly etsService: EventTrackerService,
  ) { }

  @EventPattern(redisTopics.PHARMACIST_FORM_UPDATE_SSE, Transport.REDIS)
  async handlePharmacistFormUpdateSse(@Payload() payload: PharmacistFormUpdateSseEventPayload) {
    try {
      const { visitId } = payload;
      // Send SSE event to all connected clients for this visit
       this.sseConnectionService.sendEvent(visitId, payload);
    } catch (error) {
      await this.etsService.receiveProblemEvent({
        eventObjectKey: 'pharmacistFormUpdateSseConsumer',
        message: error.message,
        fromService: 'form-service',
      });
    }
  }
}

