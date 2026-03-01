import { QUEUE_NAME } from '@n-constants/queue.constants';
import { InjectQueue } from '@nestjs/bullmq';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FormType } from '@prisma/client';
import { Queue } from 'bullmq';
import { FieldService } from './field/field.service';
import { FormResponseService } from './form-response/form-response.service';

@Controller()
export class FormServiceGrpcController {
  constructor(
    private readonly fieldService: FieldService,
    private readonly formResponseService: FormResponseService,
    @InjectQueue(QUEUE_NAME.FORM) private formQueue: Queue,
  ) { }

  @GrpcMethod('FormServices', 'updateListDisease')
  async updateListDisease(data: {
    platformId: number;
    options: string[];
  }) {
    await this.fieldService.updateDiseases(data.platformId, data.options);
  }

  @GrpcMethod('FormServices', 'getListFormResponsesByReferenceCodes')
  async getListFormResponsesByReferenceCodes(data: {
    platformId: number;
    referenceCodes: string[];
    formType: string;
  }) {
    const type = data.formType as FormType;
    const result = await this.formResponseService.getListFormResponsesByReferenceCodes(data.platformId, data.referenceCodes, type);
    return {
      formResponses: result,
    };
  }

  @GrpcMethod('FormServices', 'getReExaminationDatesByReferenceCodes')
  async getReExaminationDatesByReferenceCodesGrpc(data: {
    platformId: number;
    referenceCodes: string[];
  }) {
    const result = await this.formResponseService.getReExaminationDatesByReferenceCodes(data.platformId, data.referenceCodes);

    return {
      reExaminationDates: result?.map((item) => item.reExaminationDate),
    };
  }

  @GrpcMethod('FormServices', 'getListFieldResponsesByReferenceCodeAndName')
  async findFieldResponsesByReferenceCodeAndName(data: {
    platformId: number;
    referenceCodes: string[];
    fieldName: string;
  }) {
    const result = await this.formResponseService.getListFieldResponsesByReferenceCodeAndName(data.platformId, data.referenceCodes, data.fieldName);
    return {
      fieldResponses: result.map((item) => ({
        ...item,
        metadata: JSON.stringify(item.metadata),
      })),
    };
  }

  @GrpcMethod('FormServices', 'getListFieldsByIds')
  async getListFieldsByIds(data: {
    platformId: number;
    fieldIds: number[];
  }) {
    const result = await this.fieldService.findByIds(data.fieldIds);
    return {
      fields: result.map((field) => ({
        ...field,
        metadata: JSON.stringify(field.metadata),
      })),
    };
  }

  @GrpcMethod('FormServices', 'saveCheckupFormPdf')
  async saveCheckupFormPdf(data: {
    platformId: number;
    referenceCode: string;
  }) {
    const result = await this.formQueue.add(QUEUE_NAME.FORM, {
      platformId: data.platformId,
      referenceCode: data.referenceCode,
    });
    return {
      result,
    };
  }
}
