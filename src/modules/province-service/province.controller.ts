import {
  Controller,
  Get,
  Param,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '@n-database/prisma/prisma.service';

@Controller('province')
@ApiTags('Province')
export class ProvinceController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Get list of provinces/cities' })
  @ApiResponse({ status: 200, description: 'List of provinces/cities' })
  async getListProvinces() {
    return this.prisma.provinceServiceProvince.findMany({
      orderBy: { name: 'asc' },
    });
  }

  @Get('/district/:provinceId')
  @ApiOperation({ summary: 'Get list of districts by province/city' })
  @ApiResponse({ status: 200, description: 'List of districts' })
  @ApiResponse({ status: 404, description: 'Province/city not found' })
  async getListDistricts(@Param('provinceId') provinceId: string) {
    const province = await this.prisma.provinceServiceProvince.findUnique({
      where: { id: Number(provinceId) },
    });

    if (!province) {
      throw new NotFoundException('Province/city not found');
    }

    return this.prisma.provinceServiceDistrict.findMany({
      where: { provinceId: Number(provinceId) },
      orderBy: { name: 'asc' },
    });
  }

  @Get('/ward/:districtId')
  @ApiOperation({ summary: 'Get list of wards by district' })
  @ApiResponse({ status: 200, description: 'List of wards' })
  @ApiResponse({ status: 404, description: 'District not found' })
  async getListWards(@Param('districtId') districtId: string) {
    const district = await this.prisma.provinceServiceDistrict.findUnique({
      where: { id: Number(districtId) },
    });

    if (!district) {
      throw new NotFoundException('District not found');
    }

    return this.prisma.provinceServiceWard.findMany({
      where: { districtId: Number(districtId) },
      orderBy: { name: 'asc' },
    });
  }
}
