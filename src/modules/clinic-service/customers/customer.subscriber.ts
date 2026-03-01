import { redisTopics } from '@n-constants/redis-topic.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { CustomerDataChangeEvent } from '@n-modules/customer-service/customers/dto/event.dto';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { logger } from '@n-utils';
import { Controller } from '@nestjs/common';
import { EventPattern, Payload, Transport } from '@nestjs/microservices';

@Controller()
export class CustomerSubscriber {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly etsService: EventTrackerService,
  ) { }

  @EventPattern(redisTopics.CHANGE_CUSTOMER, Transport.REDIS)
  async consumeCustomerChangeEvent(@Payload() payload: CustomerDataChangeEvent) {
    if (payload.type === 'CREATE') {
      this.logger.info('Ignore create customer event');
      return;
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.clinicServiceVisit.updateMany({
          data: {
            customerName: payload.data.name,
            customerPhone: payload.data.phone,
          },
          where: {
            customerId: payload.data.id,
          },
        });

        await tx.clinicServiceVisitSummary.updateMany({
          data: {
            customerName: payload.data.name,
            customerPhone: payload.data.phone,
          },
          where: {
            customerId: payload.data.id,
          },
        });
      });
    } catch (error) {
      await this.etsService.receiveProblemEvent({
        eventObjectKey: 'updateCustomerData',
        message: error.message,
        fromService: 'clinic-service',
      });
    }
  }
}
