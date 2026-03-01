import { redisTopics } from '@n-constants/redis-topic.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { UpsertCateEventPayload } from '@n-modules/category-service/categories/dto/event.dto';
import { Controller } from '@nestjs/common';
import { EventPattern, Payload, Transport } from '@nestjs/microservices';

@Controller()
export class CategorySubscriber {
  constructor(private readonly prisma: PrismaService) { }

  @EventPattern(redisTopics.UPSERT_CATEGORY, Transport.REDIS)
  upsertCategoryConsumer(@Payload() data: UpsertCateEventPayload) {
    return this.prisma.reportServiceCategory.upsert({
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
  }
}
