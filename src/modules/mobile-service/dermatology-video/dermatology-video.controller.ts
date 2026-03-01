import { AuthMobileToken } from '@n-decorators';
import {
  Controller, Get, Param, ParseIntPipe, Req
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DermatologyVideoService } from './dermatology-video.service';

@Controller('mobile-customers')
@ApiTags('Mobile Customers')
export class DermatologyVideoController {
  constructor(private readonly dermatologyVideoService: DermatologyVideoService) {}

  @Get('dermatology-videos')
  @AuthMobileToken()
  async getDermatologyVideos(@Req() request) {
    const platformId = request?.user?.platformId;
    const result = await this.dermatologyVideoService.getDermatologyVideos(platformId, {});
    return result;
  }

  @Get('dermatology-video/:id')
  @AuthMobileToken()
  async getDermatologyVideoById(@Req() request, @Param('id', ParseIntPipe) dermatologyVideoId: number) {
    const platformId = request?.user?.platformId;
    const result = await this.dermatologyVideoService.getDermatologyVideoById(platformId, dermatologyVideoId);
    return result;
  }
}
