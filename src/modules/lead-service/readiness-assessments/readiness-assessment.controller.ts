import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Controller, Get, Param, ParseIntPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { ReadinessAssessmentService } from './readiness-assessment.service';

@Controller('readiness-assessment')
@ApiTags('Lead Readiness Assessment')
export class ReadinessAssessmentController {
  constructor(private readonly readinessAssessmentService: ReadinessAssessmentService) { }

  @Get('by-lead/:leadId')
  @Permissions([Permission.GET_LEAD_READINESS_ASSESSMENTS])
  @AuthClaims()
  async findReadinessCriteriasWithAssessmentByLeadId(
  @GetUser() user: GetUserDto,
    @Param('leadId', ParseIntPipe) leadId: number,
  ) {
    return this.readinessAssessmentService.findReadinessCriteriasWithAssessmentByLeadId(user.platformId, leadId);
  }
}
