import { InjectQueue } from '@nestjs/bullmq';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { Queue } from 'bullmq';
import { QUEUE_NAME } from '@n-constants';
import { PrescriptionsService } from './prescriptions/prescriptions.service';
import { ElectronicInvoicesService } from './electronic-invoices/electronic-invoices.service';

@Controller()
export class IntegrationServiceGrpcController {
  constructor(
    @InjectQueue(QUEUE_NAME.INTEGRATION) private integrationQueue: Queue,
    private readonly prescriptionsService: PrescriptionsService,
    private readonly electronicInvoicesService: ElectronicInvoicesService,
  ) { }

  @GrpcMethod('IntegrationServices', 'createIntegratedPrescription')
  async createIntegratedPrescription(data: {
    platformId: number;
    visitId: number;
    customerId: number;
  }) {
    await this.integrationQueue.add('createPrescription', data);
    return 'Create prescription successfully';
  }

  @GrpcMethod('IntegrationServices', 'updateIntegratedPrescriptionMedicalInfo')
  async updateIntegratedPrescriptionMedicalInfo(data: {
    platformId: number;
    visitId: number;
    diagnosis: string;
  }) {
    await this.integrationQueue.add('updatePrescriptionMedicalInfo', data);
    return 'Update prescription successfully';
  }

  @GrpcMethod('IntegrationServices', 'updateIntegratedPrescriptionAppointmentInfo')
  async updateIntegratedPrescriptionAppointmentInfo(data: {
    platformId: number;
    visitId: number;
    appointmentDate: string;
    advice: string;
  }) {
    await this.integrationQueue.add('updatePrescriptionAppointmentInfo', data);
    return 'Update prescription successfully';
  }

  @GrpcMethod('IntegrationServices', 'updateIntegratedPrescriptionCustomerInfo')
  async updateIntegratedPrescriptionCustomerInfo(data: {
    platformId: number;
    customerId: number;
  }) {
    await this.integrationQueue.add('updatePrescriptionCustomerInfo', data);
    return 'Update prescription successfully';
  }

  @GrpcMethod('IntegrationServices', 'updateIntegratedPrescriptionItems')
  async updateIntegratedPrescriptionItems(data: {
    platformId: number;
    visitId: number;
  }) {
    await this.integrationQueue.add('updatePrescriptionItems', data);
    return 'Update prescription items successfully';
  }

  @GrpcMethod('IntegrationServices', 'encryptPassword')
  async encryptPassword(data: {
    password: string;
  }) {
    const encryptedPassword = this.prescriptionsService.encrypt(data.password);
    return {
      encryptedPassword,
    };
  }

  @GrpcMethod('IntegrationServices', 'getIntegratedPrescriptionByReferenceCode')
  async getIntegratedPrescriptionByReferenceCode(data: {
    platformId: number;
    referenceCode: string;
  }) {
    const prescription = await this.prescriptionsService.getByReferenceCode(data.platformId, data.referenceCode);
    return {
      result: prescription,
    };
  }

  @GrpcMethod('IntegrationServices', 'createElectronicInvoice')
  async createElectronicInvoice(data: {
    payload: string;
  }) {
    await this.electronicInvoicesService.createElectronicInvoice(data.payload);
    return 'Create electronic invoice successfully';
  }

  @GrpcMethod('IntegrationServices', 'getElectronicInvoiceByOrderCode')
  async getElectronicInvoiceByOrderCode(data: {
    platformId: number;
    code: string;
  }) {
    const electronicInvoice = await this.electronicInvoicesService.getElectronicInvoiceByOrderCode(data.platformId, data.code);
    return electronicInvoice;
  }
}
