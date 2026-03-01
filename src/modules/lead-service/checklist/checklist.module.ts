import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { StatusRepository } from '../statuses/status.repository';
import { ChecklistController } from './checklist.controller';
import { ChecklistRepository } from './checklist.repository';
import { ChecklistService } from './checklist.service';

@Module({
  controllers: [ChecklistController],
  providers: [ChecklistRepository, ChecklistService, StatusRepository],
  imports: [EventTrackerServiceModule],
  exports: [ChecklistRepository, ChecklistService],
})
export class ChecklistModule { }
