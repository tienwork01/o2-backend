import { Injectable } from '@nestjs/common';
import { DoseLogRepository } from './dose-log.repository';
import { FilterDoseLogsDto } from './dtos/filter-dose-logs.dto';

@Injectable()
export class DoseLogService {
  constructor(private readonly doseLogRepository: DoseLogRepository) { }

  async findAll(platformId: number, filter: FilterDoseLogsDto) {
    return this.doseLogRepository.findDoseLogs(platformId, filter);
  }
}
