import {
  Controller,
  Get,
  Param,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '@n-database/prisma/prisma.service';

@Controller('province-v2')
@ApiTags('Province-v2')
export class ProvinceV2Controller {
  constructor(private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Get list of provinces/cities' })
  @ApiResponse({ status: 200, description: 'List of provinces/cities' })
  async getListProvinces() {
    return this.prisma.provinceServiceProvinceV2.findMany({
      orderBy: { id: 'asc' },
    });
  }

  @Get('/ward/:provinceId')
  @ApiOperation({ summary: 'Get list of ward by province/city' })
  @ApiResponse({ status: 200, description: 'List of ward' })
  @ApiResponse({ status: 404, description: 'Province/city not found' })
  async getListDistricts(@Param('provinceId') provinceId: string) {
    const province = await this.prisma.provinceServiceProvinceV2.findUnique({
      where: { id: Number(provinceId) },
    });

    if (!province) {
      throw new NotFoundException('Province/city not found');
    }

    return this.prisma.provinceServiceWardV2.findMany({
      where: { provinceId: Number(provinceId) },
      orderBy: { id: 'asc' },
    });
  }
}
