import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { UpdatePlatformDto } from './dto/update-platform.dto';
import { PlatformRepository } from './platform.repository';

@Injectable()
export class PlatformService {
  constructor(
    private readonly platformRepository: PlatformRepository,
  ) {}

  async getPlatformById(platformId: number) {
    const platform = await this.platformRepository.findById(platformId);
    if (!platform) {
      throw new BaseException(Errors.PLATFORM.PLATFORM_NOT_FOUND);
    }

    return platform;
  }

  async updatePlatform(platformId: number, data: UpdatePlatformDto) {
    return this.platformRepository.updatePlatform(platformId, data);
  }
}
