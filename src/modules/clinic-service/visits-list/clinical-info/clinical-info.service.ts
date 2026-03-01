import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { ClinicalInfoRepository } from './clinical-info.repository';

@Injectable()
export class ClinicalInfoService {
  constructor(
    private readonly clinicalInfoRepository: ClinicalInfoRepository,
  ) { }

  async updateVisitClinicalInfo(platformId: number, visitId: number, data: {
    progresses: string[];
    stages: string[];
  }) {
    const visit = await this.clinicalInfoRepository.findById(platformId, visitId);

    if (!visit) {
      throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
    }

    await Promise.all([
      this.clinicalInfoRepository.updateVisitClinicalProgress(platformId, visitId, data.progresses),
      this.clinicalInfoRepository.updateVisitClinicalStage(platformId, visitId, data.stages),
    ]);
  }
}
