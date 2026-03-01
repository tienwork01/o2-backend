import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { CampaignsRepository } from './campaign.repository';
import {
  CreateCampaignDto,
  UpdateCampaignDto,
} from './dto/create-campaign.dto';
import { FilterCampaignDto } from './dto/filter-campaign';

@Injectable()
export class CampaignService {
  constructor(
    private readonly campaignsRepository: CampaignsRepository,
  ) { }

  async findAll(platformId: number, filter: FilterCampaignDto) {
    const data = await this.campaignsRepository.findAll(platformId, filter);
    const count = await this.campaignsRepository.count(platformId, filter);
    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async create(platformId: number, data: CreateCampaignDto) {
    const existedCampaign = await this.campaignsRepository.findByNameAndChannel(platformId, data.name, data.channel);

    if (existedCampaign) {
      throw new BaseException(Errors.LEAD.CAMPAIGN_ALREADY_EXISTS);
    }

    return this.campaignsRepository.create({
      platformId,
      ...data,
    });
  }

  async update(platformId: number, id: number, data: UpdateCampaignDto) {
    const findById = await this.campaignsRepository.findById(platformId, id);

    if (!findById) {
      throw new BaseException(Errors.LEAD.CAMPAIGN_NOT_FOUND);
    }

    if (data.isActive) {
      const name = data.name !== undefined ? data.name : findById.name;
      const channel = data.channel !== undefined ? data.channel : findById.channel;

      const existedCampaign = await this.campaignsRepository.findByNameAndChannel(platformId, name, channel);

      if (existedCampaign && existedCampaign.id !== id) {
        throw new BaseException(Errors.LEAD.CAMPAIGN_ALREADY_EXISTS);
      }
    }

    return this.campaignsRepository.update(platformId, id, data);
  }
}
