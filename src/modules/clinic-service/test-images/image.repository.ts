import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { CreateTestImageParams } from './dto/create-img.dto';

@Injectable()
export class TestImageRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async createImages(platformId: number, visitId: number, data: CreateTestImageParams) {
    const newImg = await this.prismaService.clinicServiceTestImage.createMany({
      data: data.url.map((item) => ({
        platformId,
        visitId,
        url: item,
      })),
    });
    return newImg;
  }

  async deleteImageById(platformId: number, id: number) {
    return this.prismaService.clinicServiceTestImage.delete({
      where: {
        id,
        platformId,
      },
    });
  }
}
