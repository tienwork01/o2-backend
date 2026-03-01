import {
  Body, Controller, Get, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { BannerService } from './banner.service';
import { FilterBannerImageDto } from './dtos/filter-banner.dto';
import { CreateBannerImage } from './dtos/create-banner.dto';

@Controller('banner-images')
@ApiTags('Banner Images')
export class BannerController {
  constructor(private readonly bannerService: BannerService) { }

  private readonly PLATFORM_ID = 1;

  @Get()
  findAll(@Query() filter: FilterBannerImageDto) {
    return this.bannerService.findAll(this.PLATFORM_ID, filter);
  }

  @Post()
  create(@Body() data: CreateBannerImage) {
    return this.bannerService.create(this.PLATFORM_ID, data);
  }
}
