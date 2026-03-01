import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { MobilePlatform } from '@prisma/client';

@Injectable()
export class AppVersionRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async findAppVersion(platformId: number, mobilePlatform: MobilePlatform, version: string) {
    return this.prismaService.mobileServiceAppVersion.findFirst({
      where: { platformId, mobilePlatform, version },
    });
  }

  async findNewerVersions(platformId: number, mobilePlatform: MobilePlatform, versionId: number) {
    return this.prismaService.mobileServiceAppVersion.findMany({
      where: { platformId, mobilePlatform, id: { gt: versionId } },
      orderBy: { id: 'desc' },
    });
  }
}
