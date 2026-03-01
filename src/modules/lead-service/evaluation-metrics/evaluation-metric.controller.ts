import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { EvaluationMetricService } from './evaluation-metric.service';
import { CreateEvaluationMetricDto, UpdateEvaluationMetricDto } from './dto/create-evaluation-metric.dto';
import { CreateEvaluationMetricIndicatorDto, UpdateEvaluationMetricIndicatorDto } from './dto/create-evaluation-metric-indicator.dto';
import { FilterEvaluationMetricDto } from './dto/filter-evaluation-metric';

@Controller('evaluation-metric')
@ApiTags('Lead Service Evaluation Metric')
export class EvaluationMetricController {
  constructor(private readonly evaluationMetricService: EvaluationMetricService) { }

  @Get()
  @Permissions([Permission.GET_EVALUATION_METRIC])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterEvaluationMetricDto,
  ) {
    return this.evaluationMetricService.findAll(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_EVALUATION_METRIC])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() createChecklistDto: CreateEvaluationMetricDto,
  ) {
    return this.evaluationMetricService.createEvaluationMetric(user.platformId, createChecklistDto);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_EVALUATION_METRIC])
  @AuthClaims()
  async update(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number, @Body() updateChecklistDto: UpdateEvaluationMetricDto) {
    return this.evaluationMetricService.updateEvaluationMetricById(user.platformId, id, updateChecklistDto);
  }

  @Delete(':id')
  @Permissions([Permission.DELETE_EVALUATION_METRIC])
  @AuthClaims()
  async delete(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number) {
    return this.evaluationMetricService.deleteEvaluationMetricById(user.platformId, id);
  }

  @Post('indicator')
  @Permissions([Permission.CREATE_EVALUATION_METRIC_INDICATOR])
  @AuthClaims()
  async createIndicator(@GetUser() user: GetUserDto, @Body() createIndicatorDto: CreateEvaluationMetricIndicatorDto) {
    return this.evaluationMetricService.createEvaluationMetricIndicator(user.platformId, createIndicatorDto);
  }

  @Patch('indicator/:id')
  @Permissions([Permission.UPDATE_EVALUATION_METRIC_INDICATOR])
  @AuthClaims()
  async updateIndicator(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number, @Body() updateIndicatorDto: UpdateEvaluationMetricIndicatorDto) {
    return this.evaluationMetricService.updateEvaluationMetricIndicatorById(user.platformId, id, updateIndicatorDto);
  }

  @Delete('indicator/:id')
  @Permissions([Permission.DELETE_EVALUATION_METRIC_INDICATOR])
  @AuthClaims()
  async deleteIndicator(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number) {
    return this.evaluationMetricService.deleteEvaluationMetricIndicatorById(user.platformId, id);
  }
}
