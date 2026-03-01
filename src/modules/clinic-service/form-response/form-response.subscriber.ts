import { redisTopics } from '@n-constants/redis-topic.constant';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { Controller } from '@nestjs/common';
import { ClinicFormType } from '@prisma/client';
import {
  EventPattern, Payload, Transport,
} from '@nestjs/microservices';
import { FormResponseRepository } from './form-response.repository';
import { FormResponseEventPayload } from './dto/event.dto';
import { FormResponseService } from './form-response.service';

@Controller()
export class FormResponseSubscriber {
  constructor(
    private readonly etsService: EventTrackerService,
    private readonly formResponseRepository: FormResponseRepository,
    private readonly formResponseService: FormResponseService,
  ) { }

  @EventPattern(redisTopics.UPDATE_CLINIC_FORM_RESPONSE, Transport.REDIS)
  async FormResponseSubscriber(@Payload() { customerId, referenceCode }: FormResponseEventPayload) {
    try {
      const PLATFORM_ID = 1;
      const fieldResponses = await this.formResponseRepository.findFieldResponsesByCustomerId(PLATFORM_ID, Number(customerId));

      await this.formResponseService.updateFieldResponse(
        PLATFORM_ID,
        {
          referenceCode,
          formType: ClinicFormType.MEDICAL_RECORD,
          fields: fieldResponses
            .filter((item) => item.metadata)
            .map((fieldResponse) => ({
              fieldId: fieldResponse.fieldId,
              metadata: typeof fieldResponse.metadata === 'object' && fieldResponse.metadata !== null && !Array.isArray(fieldResponse.metadata)
                ? fieldResponse.metadata as { [key: string]: any }
                : {},
            })),
        },
      );
    } catch (error) {
      await this.etsService.receiveProblemEvent({
        eventObjectKey: 'updateClinicFormResponseConsumer',
        message: error.message,
        fromService: 'clinic-service',
      });
    }
  }
}
