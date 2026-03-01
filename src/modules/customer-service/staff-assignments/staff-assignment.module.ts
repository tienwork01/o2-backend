import { Module } from '@nestjs/common';
import { EventTrackerServiceModule } from '../../event-tracker-service/event-tracker-service.module';
import { StaffAssignmentRepository } from './staff-assignment.repository';
import { StaffSubscriber } from './staff-assignment.subscriber';

@Module({
  imports: [EventTrackerServiceModule],
  controllers: [StaffSubscriber],
  providers: [StaffAssignmentRepository],
  exports: [StaffAssignmentRepository],
})
export class StaffAssignmentModule {}
