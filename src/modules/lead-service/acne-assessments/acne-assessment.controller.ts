import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Controller, Get, Param, ParseIntPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { AcneAssessmentService } from './acne-assessment.service';

@Controller('acne-assessment')
@ApiTags('Acne Assessment')
export class AcneAssessmentController {
  constructor(private readonly acneAssessmentService: AcneAssessmentService) { }

  @Get('by-lead/:leadId')
  @Permissions([Permission.GET_ACNE_ASSESSMENTS])
  @AuthClaims()
  async findAcneLocationsWithAssessmentByLeadId(
  @GetUser() user: GetUserDto,
    @Param('leadId', ParseIntPipe) leadId: number,
  ) {
    return this.acneAssessmentService.findAcneLocationsWithAssessmentByLeadId(user.platformId, leadId);
  }
}
