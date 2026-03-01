import { Module } from '@nestjs/common';
import { DermatologyVideoController } from './dermatology-video.controller';
import { DermatologyVideoRepository } from './dermatology-video.repository';
import { DermatologyVideoService } from './dermatology-video.service';

@Module({
  imports: [],
  providers: [DermatologyVideoService, DermatologyVideoRepository],
  controllers: [DermatologyVideoController],
  exports: [DermatologyVideoService],
})
export class DermatologyVideoModule {}
