import { Injectable } from '@nestjs/common';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class DermatologyVideoRepository {
  constructor(
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  async findDermatologyVideoById(platformId: number, dermatologyVideoId: number) {
    return this.prismaReplicaService.mobileServiceDermatologyVideo.findFirst({
      where: {
        id: dermatologyVideoId,
        platformId,
      },
    });
  }

  async findDermatologyVideos(platformId: number, filter: Prisma.MobileServiceDermatologyVideoWhereInput) {
    return this.prismaReplicaService.mobileServiceDermatologyVideo.findMany({
      where: {
        platformId,
        ...filter,
      },
    });
  }
}
