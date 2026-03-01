import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { SortOrder } from '@n-constants';
import { ImageType } from '@prisma/client';
import { CreateVisitedImageParams } from './dto/create-img.dto';

@Injectable()
export class VisitedImageRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async createImages(platformId: number, visitId: number, items: CreateVisitedImageParams[]) {
    const newImg = await this.prismaService.clinicServiceImage.createMany({
      data: items.map((item) => ({
        platformId,
        visitId,
        url: item.url,
        type: item.type,
      })),
    });
    return newImg;
  }

  async getImageByVisitId(platformId: number, visitId: number, type?: ImageType) {
    return this.prismaService.clinicServiceImage.findMany({
      where: {
        visitId,
        platformId,
        ...(type ? { type } : {}),
      },
      orderBy: [
        {
          type: SortOrder.ASC,
        },
        {
          createdAt: SortOrder.DESC,
        },
      ],
    });
  }

  async deleteImageById(platformId: number, id: number) {
    return this.prismaService.clinicServiceImage.delete({
      where: {
        id,
        platformId,
      },
    });
  }
}
