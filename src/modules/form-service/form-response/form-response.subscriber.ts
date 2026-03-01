import { redisTopics } from '@n-constants/redis-topic.constant';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { Controller } from '@nestjs/common';
import { FormServiceFieldResponse } from '@prisma/client';
import {
  EventPattern, Payload, Transport,
} from '@nestjs/microservices';
import { FormResponseEventPayload } from './dto/event.dto';
import { FormResponseRepository } from './form-response.repository';

@Controller()
export class FormResponseSubscriber {
  constructor(
    private readonly etsService: EventTrackerService,
    private readonly formResponseRepository: FormResponseRepository,
  ) { }

  @EventPattern(redisTopics.UPSERT_FORM_RESPONSE, Transport.REDIS)
  async FormResponseSubscriber(@Payload() { referenceCode, formType, fields }: FormResponseEventPayload) {
    try {
      if (!fields.length) return;

      const fieldResponses = await this.formResponseRepository.getListFieldResponseByReferenceCodeAndFormType(1, referenceCode, formType, fields.map((field) => field.fieldId));

      const linkedFieldIds = fieldResponses.filter((one) => (one.field.metadata as { linkFieldId: number })?.linkFieldId)
        .map((one) => (one.field.metadata as { linkFieldId: number })?.linkFieldId);

      let linkFieldResponses: FormServiceFieldResponse[];

      if (linkedFieldIds.length) {
        const listFormResponses = await this.formResponseRepository.findFormResponsesByReferenceCode(1, referenceCode);

        linkFieldResponses = await this.formResponseRepository.findFieldResponsesByIds(1, listFormResponses.map((one) => one.id), linkedFieldIds, false);
      }

      const listData = fields.flatMap((field) => {
        const fieldResponse = fieldResponses.find((one) => one.fieldId === field.fieldId);
        const linkedFieldId = (fieldResponse.field.metadata as { linkFieldId: number })?.linkFieldId;
        const linkFieldResponseId = linkFieldResponses?.find((one) => one.fieldId === linkedFieldId)?.id;
        if (linkFieldResponseId) {
          return [{
            id: fieldResponse.id,
            metadata: field.metadata,
          }, {
            id: linkFieldResponseId,
            metadata: field.metadata,
          }];
        }
        return [
          {
            id: fieldResponse.id,
            metadata: field.metadata,
          },
        ];
      });

      await this.formResponseRepository.updateFieldResponses(1, listData);
    } catch (error) {
      await this.etsService.receiveProblemEvent({
        eventObjectKey: 'upsertFormResponseConsumer',
        message: error.message,
        fromService: 'form-service',
      });
    }
  }
}
