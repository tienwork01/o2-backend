import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, Permissions, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { Permission } from '@n-constants';
import { FilterDoseLogsDto } from './dtos/filter-dose-logs.dto';
import { DoseLogService } from './dose-log.service';

@Controller('dose-logs')
@ApiTags('Dose Logs')
export class DoseLogController {
  constructor(private readonly doseLogService: DoseLogService) {}

  @Get()
  @Permissions([Permission.GET_TREATMENT_DOSE_LOGS])
  @AuthClaims()
  getTreatmentDoseLogs(
  @GetUser() user: GetUserDto,
    @Query() query: FilterDoseLogsDto,
  ) {
    return this.doseLogService.findAll(user.platformId, query);
  }
}
