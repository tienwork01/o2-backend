import { redisTopics } from '@n-constants/redis-topic.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { UpsertCateEventPayload } from '@n-modules/category-service/categories/dto/event.dto';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { Controller } from '@nestjs/common';
import { EventPattern, Payload, Transport } from '@nestjs/microservices';

@Controller()
export class CategoriesSubscriber {
  constructor(private readonly prisma: PrismaService, private readonly etsService: EventTrackerService) { }

  private readonly categoryModel = this.prisma.leadServiceCategory;

  @EventPattern(redisTopics.UPSERT_CATEGORY, Transport.REDIS)
  async upsertCategoryConsumer(@Payload() data: UpsertCateEventPayload) {
    try {
      if (data.isDefault) {
        await this.categoryModel.updateMany({
          where: {
            platformId: data.platformId,
            categoryType: data.categoryType,
            isDefault: true,
          },
          data: {
            isDefault: false,
          },
        });
      }

      await this.categoryModel.upsert({
        create: {
          ...data,
        },
        update: {
          ...data,
        },
        where: {
          id: data.id,
        },
      });
    } catch (error) {
      await this.etsService.receiveProblemEvent({
        eventObjectKey: 'upsertCategoryConsumer',
        message: error.message,
        fromService: 'lead-service',
      });
    }
  }
}
