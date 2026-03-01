import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { FilterReportNurseDto } from './dto/filter-report-nurse.dto';
import { ReportNurseService } from './report-nurse.service';

@Controller('report-nurse')
@ApiTags('Report-nurse')
export class ReportNurseController {
  constructor(private readonly reportNurseService: ReportNurseService) { }

  @Get()
  @AuthClaims()
  @Permissions([Permission.VIEW_REPORT_NURSE])
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterReportNurseDto,
  ) {
    const { platformId } = user;
    return this.reportNurseService.findAll(platformId, filter);
  }
}
