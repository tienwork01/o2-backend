import { redisTopics } from '@n-constants/redis-topic.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { UpdateStaffEventDto } from '@n-modules/auth-service/users/dto/event.dto';
import { EventTrackerService } from '@n-modules/event-tracker-service/event-tracker/event-tracker.service';
import { logger } from '@n-utils';
import { Controller } from '@nestjs/common';
import { EventPattern, Payload, Transport } from '@nestjs/microservices';

@Controller()
export class StaffSubscriber {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly etsService: EventTrackerService,
  ) { }

  @EventPattern(redisTopics.UPDATE_STAFF, Transport.REDIS)
  async consumeUpdateStaffEvent(@Payload() payload: UpdateStaffEventDto) {
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.clinicServiceQueueStaff.updateMany({
          data: {
            staffTitleId: payload.staffTitleId,
            staffName: payload.staffName,
            staffPhone: payload.staffPhone,
          },
          where: {
            staffId: payload.staffId,
          },
        });

        await tx.clinicServiceCustomerStaffAssignment.updateMany({
          data: {
            staffTitleId: payload.staffTitleId,
            staffName: payload.staffName,
            staffPhone: payload.staffPhone,
          },
          where: {
            staffId: payload.staffId,
          },
        });
      });
    } catch (error) {
      await this.etsService.receiveProblemEvent({
        eventObjectKey: 'updateStaffData',
        message: error.message,
        fromService: 'clinic-service',
      });
    }
  }
}
