import { redisTopics } from '@n-constants/redis-topic.constant';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { Controller } from '@nestjs/common';
import { EventPattern, Payload, Transport } from '@nestjs/microservices';
import { CategoryType } from '@prisma/client';
import { CategoriesRepository } from '../categories/categories.repository';
import { UpsertPrescriptionProductEventPayload } from './dtos/event.dto';
import { PrescriptionProductService } from './prescription-product.service';

@Controller()
export class PrescriptionProductSubscriber {
  constructor(
    private readonly etsService: EventTrackerService,
    private readonly prescriptionProductService: PrescriptionProductService,
    private readonly categoryService: CategoriesRepository,
  ) { }

  @EventPattern(redisTopics.UPSERT_PRESCRIPTION_PRODUCT, Transport.REDIS)
  async upsertPrescriptionProductConsumer(@Payload() data: UpsertPrescriptionProductEventPayload) {
    try {
      const branchs = await this.categoryService.getForTemplate(data.platformId, CategoryType.branch);

      branchs.forEach(async (branch) => {
        await this.prescriptionProductService.createPrescriptionProduct(data.platformId, {
          productId: data.productId,
          branchId: branch.id,
        });
      });
    } catch (error) {
      await this.etsService.receiveProblemEvent({
        eventObjectKey: 'upsertPrescriptionProductConsumer',
        message: error.message,
        fromService: 'product-service',
      });
    }
  }
}
