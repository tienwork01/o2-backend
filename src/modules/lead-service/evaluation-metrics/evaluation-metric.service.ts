import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors, QUEUE_NAME } from '@n-constants';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { EvaluationMetricsRepository } from './evaluation-metric.repository';
import { CreateEvaluationMetricDto, UpdateEvaluationMetricDto } from './dto/create-evaluation-metric.dto';
import { CreateEvaluationMetricIndicatorDto, UpdateEvaluationMetricIndicatorDto } from './dto/create-evaluation-metric-indicator.dto';
import { FilterEvaluationMetricDto } from './dto/filter-evaluation-metric';

@Injectable()
export class EvaluationMetricService {
  constructor(
    private readonly evaluationMetricsRepository: EvaluationMetricsRepository,
    @InjectQueue(QUEUE_NAME.LEAD_SCORE_UPDATE) private readonly leadScoreUpdateQueue: Queue,
  ) { }

  async findAll(platformId: number, filter: FilterEvaluationMetricDto) {
    return this.evaluationMetricsRepository.findAll(platformId, filter);
  }

  async createEvaluationMetric(platformId: number, data: CreateEvaluationMetricDto) {
    const checkExist = await this.evaluationMetricsRepository.findEvaluationMetricByName(platformId, data.name);

    if (checkExist) {
      throw new BaseException(Errors.LEAD.EVALUATION_METRIC_ALREADY_EXISTS);
    }
    return this.evaluationMetricsRepository.createEvaluationMetric({
      platformId,
      ...data,
    });
  }

  async deleteEvaluationMetricById(platformId: number, id: number) {
    const checklist = await this.evaluationMetricsRepository.findEvaluationMetricById(platformId, id);

    if (!checklist) {
      throw new BaseException(Errors.LEAD.EVALUATION_METRIC_NOT_FOUND);
    }

    return this.evaluationMetricsRepository.deleteEvaluationMetricById(platformId, id);
  }

  async updateEvaluationMetricById(platformId: number, id: number, data: UpdateEvaluationMetricDto) {
    const evaluationMetric = await this.evaluationMetricsRepository.findEvaluationMetricById(platformId, id);

    if (!evaluationMetric) {
      throw new BaseException(Errors.LEAD.EVALUATION_METRIC_NOT_FOUND);
    }

    const checkExist = await this.evaluationMetricsRepository.findEvaluationMetricByName(platformId, data.name);

    if (checkExist && checkExist.id !== id) {
      throw new BaseException(Errors.LEAD.EVALUATION_METRIC_ALREADY_EXISTS);
    }

    // Check if isActive status is being changed
    const isActiveChanged = data.isActive !== undefined && data.isActive !== evaluationMetric.isActive;

    const result = await this.evaluationMetricsRepository.updateEvaluationMetricById(platformId, id, data);

    // If isActive status changed, trigger queue to update all affected leads
    if (isActiveChanged) {
      await this.leadScoreUpdateQueue.add('update-lead-scores', {
        platformId,
        evaluationMetricId: id,
      });
    }

    return result;
  }

  async createEvaluationMetricIndicator(platformId: number, data: CreateEvaluationMetricIndicatorDto) {
    const { name, metricId } = data;
    const checkExist = await this.evaluationMetricsRepository.findEvaluationMetricIndicatorByNameAndMetricId(platformId, name, metricId);

    if (checkExist) {
      throw new BaseException(Errors.LEAD.EVALUATION_METRIC_INDICATOR_ALREADY_EXISTS);
    }

    return this.evaluationMetricsRepository.createEvaluationMetricIndicator({
      platformId,
      ...data,
    });
  }

  async deleteEvaluationMetricIndicatorById(platformId: number, id: number) {
    const indicator = await this.evaluationMetricsRepository.findEvaluationMetricIndicatorById(platformId, id);

    if (!indicator) {
      throw new BaseException(Errors.LEAD.EVALUATION_METRIC_INDICATOR_NOT_FOUND);
    }

    return this.evaluationMetricsRepository.deleteEvaluationMetricIndicatorById(platformId, id);
  }

  async updateEvaluationMetricIndicatorById(platformId: number, id: number, data: UpdateEvaluationMetricIndicatorDto) {
    const indicator = await this.evaluationMetricsRepository.findEvaluationMetricIndicatorById(platformId, id);

    if (!indicator) {
      throw new BaseException(Errors.LEAD.EVALUATION_METRIC_INDICATOR_NOT_FOUND);
    }

    const { name, metricId } = data;
    const checkExist = await this.evaluationMetricsRepository.findEvaluationMetricIndicatorByNameAndMetricId(platformId, name, metricId);

    if (checkExist && checkExist.id !== id) {
      throw new BaseException(Errors.LEAD.EVALUATION_METRIC_INDICATOR_ALREADY_EXISTS);
    }

    return this.evaluationMetricsRepository.updateEvaluationMetricIndicatorById(platformId, id, data);
  }
}
