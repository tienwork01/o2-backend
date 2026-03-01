import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { COMMON_CONSTANT, Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { Response } from 'express';
import { from } from 'rxjs';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { FilterLeadDto } from './dtos/filter-lead.dto';
import { LeadService } from './leads.service';
import { CreateLeadDto } from './dtos/create-lead.dto';
import { UpdateLeadDto } from './dtos/update-lead.dto';
import { UpdateLeadOnEvaluationMetricIndicatorDto } from './dtos/update-lead-indicator.dto';
import { UpdateLeadOnChecklistItemDto } from './dtos/update-lead-checklist-itemdto';
import { UpdateLeadOnAcneAssessmentDto } from './dtos/update-lead-acne-assessment';
import { UpdateLeadOnReadinessAssessmentDto } from './dtos/update-lead-readiness-assessment';
import { UpdateLeadAcneTypeDto } from './dtos/update-lead-acne-type.dto';
import { UpdateLeadSkinTypeDto } from './dtos/update-lead-skin-type.dto';

@Controller('leads')
@ApiTags('Lead Service')
export class LeadController {
  constructor(
    private readonly leadService: LeadService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get()
  @Permissions([Permission.GET_LEADS])
  @AuthClaims()
  async findAll(
    @GetUser() user: GetUserDto,
    @Query() query: FilterLeadDto,
  ) {
    const newFilter: FilterLeadDto = { ...query };
    if (newFilter.byMe) {
      newFilter.staffAssignmentIds = [user.id];
    }
    return this.leadService.findAll(user.platformId, newFilter);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_LEADS])
  @AuthClaims()
  async export(
    @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterLeadDto,
  ) {
    const platformId = user?.platformId;

    const newFilter: FilterLeadDto = { ...filter };
    if (newFilter.byMe) {
      newFilter.staffAssignmentIds = [user.id];
    }

    const createFetchFunc = (offset: number) => from(this.leadService.export(platformId, newFilter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Post()
  @Permissions([Permission.CREATE_LEAD])
  @AuthClaims()
  createLead(
    @GetUser() user: GetUserDto,
    @Body() body: CreateLeadDto,
  ) {
    return this.leadService.create(user, body);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_LEAD])
  @AuthClaims()
  updateLead(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadDto,
  ) {
    return this.leadService.update(user, id, body);
  }

  @Get(':id')
  @Permissions([Permission.GET_LEAD])
  @AuthClaims()
  getLead(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.leadService.getLead(user.platformId, id);
  }

  @Patch(':id/indicator')
  @Permissions([Permission.UPDATE_LEAD])
  @AuthClaims()
  updateLeadOnEvaluationMetricIndicator(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadOnEvaluationMetricIndicatorDto,
  ) {
    return this.leadService.updateLeadOnEvaluationMetricIndicator(user.platformId, id, body);
  }

  @Patch(':id/checklist')
  @Permissions([Permission.UPDATE_LEAD])
  @AuthClaims()
  updateLeadOnChecklistItem(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadOnChecklistItemDto,
  ) {
    return this.leadService.updateLeadOnChecklistItem(user.platformId, id, body);
  }

  @Patch(':id/acne-assessment')
  @Permissions([Permission.UPDATE_LEAD])
  @AuthClaims()
  updateLeadOnAcneAssessment(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadOnAcneAssessmentDto,
  ) {
    return this.leadService.updateLeadOnAcneAssessment(user.platformId, id, body);
  }

  @Patch(':id/readiness-assessment')
  @Permissions([Permission.UPDATE_LEAD])
  @AuthClaims()
  updateLeadOnReadinessAssessment(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadOnReadinessAssessmentDto,
  ) {
    return this.leadService.updateLeadOnReadinessAssessment(user.platformId, id, body);
  }

  @Patch(':id/acne-type')
  @Permissions([Permission.UPDATE_LEAD])
  @AuthClaims()
  updateLeadAcneType(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadAcneTypeDto,
  ) {
    return this.leadService.updateLeadAcneType(user, id, body);
  }

  @Patch(':id/skin-type')
  @Permissions([Permission.UPDATE_LEAD])
  @AuthClaims()
  updateLeadSkinType(
    @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeadSkinTypeDto,
  ) {
    return this.leadService.updateLeadSkinType(user, id, body);
  }
}
