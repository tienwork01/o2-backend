import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QUEUE_NAME } from '@n-constants/queue.constants';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { FormServiceFieldResponse } from '@prisma/client';
import { logger } from '@n-utils';
import { FormResponseEventPayload } from './dto/event.dto';
import { FormResponseRepository } from './form-response.repository';

@Processor(QUEUE_NAME.UPSERT_FORM_RESPONSE, {
  concurrency: 5,
})
export class UpsertFormResponseProcessor extends WorkerHost {
  private readonly logger = logger({
    infoFile: 'upsert-form-response-processor-info.log',
    errorFile: 'upsert-form-response-processor-error.log',
  });

  private readonly SLOW_THRESHOLD_MS = 1000;

  constructor(
    private readonly formResponseRepository: FormResponseRepository,
    private readonly etsService: EventTrackerService,
  ) {
    super();
  }

  async process(job: Job<FormResponseEventPayload>): Promise<void> {
    const { referenceCode, formType, fields } = job.data;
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
      throw error;
    }
  }
}
