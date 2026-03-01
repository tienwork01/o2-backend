import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { StatusRepository } from '../statuses/status.repository';
import { LeadTypeController } from './lead-type.controller';
import { LeadTypesRepository } from './lead-type.repository';
import { LeadTypeService } from './lead-type.service';

@Module({
  controllers: [LeadTypeController],
  providers: [LeadTypesRepository, LeadTypeService, StatusRepository],
  imports: [EventTrackerServiceModule],
  exports: [LeadTypesRepository, LeadTypeService],
})
export class LeadTypeModule { }
