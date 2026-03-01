import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { DermatologyVideoRepository } from './dermatology-video.repository';

@Injectable()
export class DermatologyVideoService {
  constructor(
    private readonly dermatologyVideosRepository: DermatologyVideoRepository,
  ) { }

  public async getDermatologyVideos(platformId: number, filter: Prisma.MobileServiceDermatologyVideoWhereInput) {
    return this.dermatologyVideosRepository.findDermatologyVideos(platformId, filter);
  }

  public async getDermatologyVideoById(platformId: number, dermatologyVideoId: number) {
    const dermatologyVideo = await this.dermatologyVideosRepository.findDermatologyVideoById(platformId, dermatologyVideoId);

    if (!dermatologyVideo) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.DERMATOLOGY_VIDEO_NOT_FOUND);
    }

    return dermatologyVideo;
  }
}
