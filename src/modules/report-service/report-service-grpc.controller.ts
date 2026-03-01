import { InjectQueue } from '@nestjs/bullmq';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Queue } from 'bullmq';
import { ReportsRepository } from './reports.repository';

@Controller()
export class ReportServiceGrpcController {
  constructor(
    @InjectQueue('update-report') private updateReport: Queue,
    private readonly reportsRepository: ReportsRepository,
  ) { }

  @GrpcMethod('ReportServices', 'updateCashierOrConsultor')
  async updateCashierOrConsultorGrpc(data: {
    platformId: number;
    orderCode: string;
  }) {
    await this.updateReport.add('updateCommissionRevenueConsultant', data);
    return 'Update report successfully';
  }

  @GrpcMethod('ReportServices', 'updateCreatorCustomer')
  async updateCreatorCustomerGRPC(data: {
    platformId: number;
    customerId: number;
  }) {
    await this.updateReport.add('updateFirstOrderCommission', data);
    return 'Update report successfully';
  }

  @GrpcMethod('ReportServices', 'updateCreatorServiceUsage')
  async updateCreatorServiceUsageGRPC(data: {
    platformId: number;
    serviceUsageId: number;
  }) {
    await this.updateReport.add('updateServiceUsageReport', data);
    return 'Update report successfully';
  }

  @GrpcMethod('ReportServices', 'updateCommissionRevenueConsultantByVisitId')
  async updateCommissionRevenueConsultantByVisitId(data: {
    platformId: number;
    visitId: number;
  }) {
    await this.updateReport.add('updateCommissionRevenueConsultantByVisitId', data);
    return 'Update report successfully';
  }

  @GrpcMethod('ReportServices', 'createDiagnosisAndSymptomLog')
  async createDiagnosisAndSymptomLog(data: {
    platformId: number;
    visitId: number;
    diagnosis: string[];
    symptom: string[];
  }) {
    await this.updateReport.add('createDiagnosisAndSymptomLog', data);
    return 'Create diagnosis and symptom log successfully';
  }

  @GrpcMethod('ReportServices', 'getVipServiceProductIds')
  async getVipServiceProductIds(data: {
    platformId: number;
    vipServiceTypeIds: number[];
  }) {
    const productIds = await this.reportsRepository
      .findProductIdsByVipServiceTypes(data.platformId, data.vipServiceTypeIds);

    return { productIds };
  }
}
