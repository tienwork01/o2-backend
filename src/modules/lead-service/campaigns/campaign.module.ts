import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { StatusRepository } from '../statuses/status.repository';
import { CampaignController } from './campaign.controller';
import { CampaignsRepository } from './campaign.repository';
import { CampaignService } from './campaign.service';

@Module({
  controllers: [CampaignController],
  providers: [CampaignsRepository, CampaignService, StatusRepository],
  imports: [EventTrackerServiceModule],
  exports: [CampaignsRepository, CampaignService],
})
export class CampaignModule { }
