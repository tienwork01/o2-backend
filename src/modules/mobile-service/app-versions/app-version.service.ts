import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions/exception.filter';
import { Errors } from '@n-constants';
import { CheckAppVersionDto } from './dtos/check-app-version.dto';
import { AppVersionRepository } from './app-version.repository';

@Injectable()
export class AppVersionService {
  constructor(
    private readonly appVersionRepository: AppVersionRepository,
  ) { }

  async checkAppVersion(platformId: number, data: CheckAppVersionDto) {
    const { version, platform: mobilePlatform } = data;

    const appVersion = await this.appVersionRepository.findAppVersion(platformId, mobilePlatform, version);

    if (!appVersion) {
      throw new BaseException(Errors.MOBILE_SERVICE.APP_VERSION_NOT_FOUND);
    }

    const newerVersions = await this.appVersionRepository.findNewerVersions(platformId, mobilePlatform, appVersion.id);

    const shouldForceUpdate = newerVersions.some((one) => one.mandatory);

    return {
      shouldForceUpdate,
      newVersion: newerVersions[0]?.version,
    };
  }
}
