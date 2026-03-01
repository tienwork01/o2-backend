import { Module } from '@nestjs/common';
import { BannerController } from './banner.controller';
import { BannerRepository } from './banner.repository';
import { BannerService } from './banner.service';

@Module({
  imports: [],
  controllers: [BannerController],
  providers: [BannerService, BannerRepository],
})
export class BannerModule { }
