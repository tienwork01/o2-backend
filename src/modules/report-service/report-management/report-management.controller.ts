import { AuthClaims, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Controller, Get,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterReportCompanySourceDto, FilterReportContactChannelDto, FilterReportVipDto } from './dto/filter-report-management.dto';
import { ManagementReportService } from './report-management.service';

@Controller('report-management')
@ApiTags('Report Management')
export class ReportManagementController {
  constructor(private readonly managementReportService: ManagementReportService) { }

  @Get('contact-channel')
  @AuthClaims()
  async getReportContactChannel(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportContactChannelDto,
  ) {
    try {
      const platformId = user?.platformId;

      return await this.managementReportService.viewReportContactChannel(platformId, filter);
    } catch (error) {
      return error;
    }
  }

  @Get('company-source')
  @AuthClaims()
  async getReportCompanySource(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportCompanySourceDto,
  ) {
    try {
      const platformId = user?.platformId;

      return await this.managementReportService.viewReportCompanySource(platformId, filter);
    } catch (error) {
      return error;
    }
  }

  @Get('vip')
  // @Permissions([Permission.VIEW_VIP_REPORT])
  @AuthClaims()
  async getReportVip(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportVipDto,
  ) {
    return this.managementReportService.viewReportVip(user.platformId, filter);
  }
}
