import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { FormType } from '@prisma/client';
import { firstValueFrom } from 'rxjs';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { ANSWER_VALUES, FORM, FORM_NAME_MAPPING, GENERAL_GUIDE_URL, PREVIEW_URLS, REASON_STRINGS, RESPONSE_RESULT } from '@n-constants/consultation-prevention-form.constants';
import {
  GetListFormResponsesByReferenceCodesRequest,
  GetListFormResponsesByReferenceCodesResponse,
  GetListFormResponsesByReferenceCodesResponse_FormResponse,
} from '@n-protos/gen/src/protos/form-services_pb';
import { ConsultationPreventionFormRepository } from './consultation-prevention-form.repository';
import { VisitRepository } from '../visits/visit.repository';
import { Reasons } from '@n-modules/clinic-service/consultation-prevention-form/dto/reasons';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { SEXUAL } from '@n-constants/customer.constants';
import { PDFDocument } from 'pdf-lib';


@Injectable()
export class ConsultationPreventionFormService implements OnModuleInit {
  private formClient;
  private customerClient;

  constructor(
    private readonly consultationPreventionFormRepository: ConsultationPreventionFormRepository,
    private readonly httpService: HttpService,
    private readonly visitRepository: VisitRepository,
    @Inject('FORM_GRPC_SERVICE') private readonly formGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.formClient = this.formGrpc.getService('FormServices');
    this.customerClient = this.customerGrpc.getService('CustomerServices');
  }

  async mergePdfs(pdfBuffers: Buffer[]): Promise<Buffer> {
    const mergedPdf = await PDFDocument.create();
    for (const pdfBuffer of pdfBuffers) {
      const pdf = await PDFDocument.load(pdfBuffer);
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }
    const pdfBytes = await mergedPdf.save();
    return Buffer.from(pdfBytes);
  }

  async getConsultationPreventionForms(visitId: number, customerId: number, user?: GetUserDto) {
    if (!visitId && !customerId) {
      throw new BaseException(Errors.INVALID_INPUT);
    }
    let visit;
    const platformId = user?.platformId ?? 1;
    if (!visitId && customerId) {
      const visits = await this.visitRepository.getListVisitsByCustomerId(platformId, customerId);

      if (visits.length !== 0) {
        visit = visits[0];
        visitId = visit.id;
      } else {
        throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
      }
    } else {
      visit = await this.visitRepository.findByPlatformIdAndId(platformId, visitId);
      if (!visit) {
        throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
      }
    }

    if (!visit.isCheckupFormFilledV2) {
      throw new BaseException(Errors.CLINIC.VISIT_CHECKUP_FORM_NOT_FILLED);
    }

    const checkUpResultForm = await this.getFormResponse(platformId, visitId, FormType.CHECKUP_RESULT_V2);
    const resultForm = checkUpResultForm?.find(
      (f) => f.formId === FORM.REASON_FORM,
    );

    const informationCollectionForm = await this.getFormResponse(platformId, visitId, FormType.INFORMATION_COLLECTION_V2);
    const medicalHistoryForm = informationCollectionForm?.find(
      (f) => f.formId === FORM.MEDICAL_HISTORY_FORM,
    )

    const metadata: Reasons = JSON.parse(resultForm.fieldResponses[0].metadata);
    const reasons = metadata.value;
    const listResult: string[][] = [];

    for (const reason of reasons) {
      const reasonResult = await this.handleReasonMapping(reason, visitId, medicalHistoryForm);
      listResult.push(reasonResult);
    }

    listResult.push(this.handleChoicesAnswerMapping(medicalHistoryForm));
    const pdfBuffer = await this.buildConsultationPreventionFormResponse(listResult);

    return pdfBuffer;
  }

  async getConsultationPreventionFormList(
    visitId: number,
    customerId: number,
    baseUrl: string,
    user?: GetUserDto,
  ) {
    if (!visitId && !customerId) {
      throw new BaseException(Errors.INVALID_INPUT);
    }
    let visit;
    const platformId = user?.platformId ?? 1;
    if (!visitId && customerId) {
      const visits = await this.visitRepository.getListVisitsByCustomerId(platformId, customerId);

      if (visits.length !== 0) {
        visit = visits[0];
        visitId = visit.id;
      } else {
        throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
      }
    } else {
      visit = await this.visitRepository.findByPlatformIdAndId(platformId, visitId);
      if (!visit) {
        throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
      }
    }

    if (!visit.isCheckupFormFilledV2) {
      throw new BaseException(Errors.CLINIC.VISIT_CHECKUP_FORM_NOT_FILLED);
    }

    const checkUpResultForm = await this.getFormResponse(platformId, visitId, FormType.CHECKUP_RESULT_V2);
    const resultForm = checkUpResultForm?.find(
      (f) => f.formId === FORM.REASON_FORM,
    );

    const informationCollectionForm = await this.getFormResponse(platformId, visitId, FormType.INFORMATION_COLLECTION_V2);
    const medicalHistoryForm = informationCollectionForm?.find(
      (f) => f.formId === FORM.MEDICAL_HISTORY_FORM,
    );

    const metadata: Reasons = JSON.parse(resultForm.fieldResponses[0].metadata);
    const reasons = metadata.value;
    const resultKeys: string[] = [];

    for (const reason of reasons) {
      const keys = await this.handleReasonMappingToKeys(reason, visitId, medicalHistoryForm);
      resultKeys.push(...keys);
    }

    const choicesKeys = this.handleChoicesAnswerMappingToKeys(medicalHistoryForm);
    resultKeys.push(...choicesKeys);

    // Group results by form category
    const formGroups = this.groupResultsByFormCategory(resultKeys);
    const formList = [];

    for (const [category, results] of Object.entries(formGroups)) {
      if (results.length > 0) {
        const formName = FORM_NAME_MAPPING[category] || category;
        const url = `${baseUrl}/consultation-prevention-form/by-results?results=${results.join(',')}`;
        formList.push({
          name: formName,
          url,
          result: results,
        });
      }
    }

    const withPreview = formList.map((item) => {
      const category = item.result[0]?.split('_')?.[1];
      const previewUrl = category ? PREVIEW_URLS[category] : undefined;
      return {
        ...item,
        previewUrl,
      };
    });

    const generalGuide = {
      name: 'Hướng dẫn chung',
      url: GENERAL_GUIDE_URL,
      result: [],
      previewUrl: PREVIEW_URLS['0'],
    };

    return [generalGuide, ...withPreview];
  }

  async getConsultationPreventionFormListMobile(
    visitId: number,
    customerId: number,
    baseUrl: string,
    user?: GetUserDto,
  ) {
    let resolvedVisitId = visitId;
    const platformId = user?.platformId ?? 1;

    if (!resolvedVisitId) {
      const visit = await this.visitRepository.getLatestVisitByCustomerId(platformId, customerId);
      if (!visit) {
        throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
      }
      resolvedVisitId = visit.id;
    }

    const formList = await this.getConsultationPreventionFormList(resolvedVisitId, customerId, baseUrl, user);

    return formList;
  }

  async getConsultationPreventionFormsByResults(
    results: string[],
  ) {
    if (!results || results.length === 0) {
      throw new BaseException(Errors.INVALID_INPUT);
    }

    const listResult: string[][] = [];

    for (const result of results) {
      if (RESPONSE_RESULT[result]) {
        listResult.push(RESPONSE_RESULT[result]);
      }
    }

    const pdfBuffer = await this.buildConsultationPreventionFormResponse(listResult);
    return pdfBuffer;
  }

  private async handleReasonMappingToKeys(reason: string, visitId: number,
    medicalHistoryForm: GetListFormResponsesByReferenceCodesResponse_FormResponse): Promise<string[]> {
    switch (reason) {
      case REASON_STRINGS.REASON_1_1:
        return await this.handleReason1_1ToKeys(visitId);
      case REASON_STRINGS.REASON_1_2:
        return ['RESULT_1_2'];
      case REASON_STRINGS.REASON_1_3:
        return ['RESULT_1_4'];
      case REASON_STRINGS.REASON_1_4:
        return ['RESULT_1_3'];
      case REASON_STRINGS.REASON_1_5:
        return ['RESULT_1_5'];
      case REASON_STRINGS.REASON_1_6:
        return await this.handleReason1_6ToKeys(medicalHistoryForm);

      case REASON_STRINGS.REASON_2_1:
        return ['RESULT_4_1'];
      case REASON_STRINGS.REASON_2_2:
        return ['RESULT_4_2'];

      case REASON_STRINGS.REASON_3_1:
        return ['RESULT_2_1'];
      case REASON_STRINGS.REASON_3_2:
        return ['RESULT_2_2'];
      case REASON_STRINGS.REASON_3_3:
        return ['RESULT_2_3'];
      case REASON_STRINGS.REASON_3_4:
        return ['RESULT_2_4'];
      case REASON_STRINGS.REASON_4_1_1:
      case REASON_STRINGS.REASON_4_1_2:
        return ['RESULT_2_5'];
      case REASON_STRINGS.REASON_4_2:
        return ['RESULT_2_6'];
      default:
        return [];
    }
  }

  private async handleReason1_1ToKeys(visitId: number): Promise<string[]> {
    const DEFAULT_PLATFORM_ID = 1;
    const visit = await this.visitRepository
      .findByPlatformIdAndId(DEFAULT_PLATFORM_ID, visitId);
    if (!visit) {
      return [];
    }
    const customerId = visit.customerId;
    const customerInfo = await this.getCustomerInformation(DEFAULT_PLATFORM_ID, customerId);

    if (customerInfo.sex === SEXUAL.FEMALE) {
      return ['RESULT_1_1'];
    }
    return [];
  }

  private async handleReason1_6ToKeys(medicalHistoryForm: GetListFormResponsesByReferenceCodesResponse_FormResponse): Promise<string[]> {
    if (!medicalHistoryForm) {
      return [];
    }
    const groupSection = medicalHistoryForm.fieldResponses[0];
    const metadata = JSON.parse(groupSection.metadata);
    const question = metadata.groupSections[7];
    const answer = question[3].metadata.value[0];
    if (answer === ANSWER_VALUES.Q25_A || answer === ANSWER_VALUES.Q25_B) {
      return ['RESULT_1_6'];
    }
    return [];
  }

  private handleChoicesAnswerMappingToKeys(
    medicalHistoryForm: GetListFormResponsesByReferenceCodesResponse_FormResponse,
  ): string[] {
    const keys: string[] = [];
    if (!medicalHistoryForm) {
      return keys;
    }
    const groupSection = medicalHistoryForm.fieldResponses[0];
    const metadata = JSON.parse(groupSection.metadata);
    const question35 = metadata.groupSections[17];
    const answers35 = question35[3].metadata.value;

    for (const ans of answers35) {
      if (ans === ANSWER_VALUES.Q35_A) {
        keys.push('RESULT_3_1');
      }
      if (ans === ANSWER_VALUES.Q35_D) {
        keys.push('RESULT_3_2');
      }
    }
    const question36 = metadata.groupSections[18];
    const answers36 = question36[3].metadata.value;
    for (const ans of answers36) {
      if (ans === ANSWER_VALUES.Q36_A) {
        keys.push('RESULT_3_3');
      }
      if (ans === ANSWER_VALUES.Q36_B) {
        keys.push('RESULT_3_4');
      }
      if (ans === ANSWER_VALUES.Q36_C) {
        keys.push('RESULT_3_5');
      }
      if (ans === ANSWER_VALUES.Q36_D) {
        keys.push('RESULT_3_6');
      }
    }
    return keys;
  }

  private groupResultsByFormCategory(resultKeys: string[]): Record<string, string[]> {
    const groups: Record<string, string[]> = {};

    for (const resultKey of resultKeys) {
      const category = resultKey.split('_').slice(0, 2).join('_');
      if (!groups[category]) {
        groups[category] = [];
      }
      if (!groups[category].includes(resultKey)) {
        groups[category].push(resultKey);
      }
    }

    return groups;
  }


  private handleChoicesAnswerMapping(
    medicalHistoryForm: GetListFormResponsesByReferenceCodesResponse_FormResponse,
  ): string[] {
    const results: string[] = [];
    if (!medicalHistoryForm) {
      return results;
    }
    const groupSection = medicalHistoryForm.fieldResponses[0];
    const metadata = JSON.parse(groupSection.metadata);
    const question35 = metadata.groupSections[17];
    const answers35 = question35[3].metadata.value;

    for (const ans of answers35) {
      if (ans === ANSWER_VALUES.Q35_A) {
        results.push(...RESPONSE_RESULT.RESULT_3_1);
      }
      if (ans === ANSWER_VALUES.Q35_D) {
        results.push(...RESPONSE_RESULT.RESULT_3_2);
      }
    }
    const question36 = metadata.groupSections[18];
    const answers36 = question36[3].metadata.value;
    for (const ans of answers36) {
      if (ans === ANSWER_VALUES.Q36_A) {
        results.push(...RESPONSE_RESULT.RESULT_3_3);
      }
      if (ans === ANSWER_VALUES.Q36_B) {
        results.push(...RESPONSE_RESULT.RESULT_3_4);
      }
      if (ans === ANSWER_VALUES.Q36_C) {
        results.push(...RESPONSE_RESULT.RESULT_3_5);
      }
      if (ans === ANSWER_VALUES.Q36_D) {
        results.push(...RESPONSE_RESULT.RESULT_3_6);
      }
    }
    return results;
  }

  private async handleReasonMapping(reason: string, visitId: number,
    medicalHistoryForm: GetListFormResponsesByReferenceCodesResponse_FormResponse) {
    switch (reason) {
      case REASON_STRINGS.REASON_1_1:
        return await this.handleReason1_1(visitId);
      case REASON_STRINGS.REASON_1_2:
        return await this.handleReason1_2();
      case REASON_STRINGS.REASON_1_3:
        return await this.handleReason1_3();
      case REASON_STRINGS.REASON_1_4:
        return await this.handleReason1_4();
      case REASON_STRINGS.REASON_1_5:
        return await this.handleReason1_5();
      case REASON_STRINGS.REASON_1_6:
        return await this.handleReason1_6(medicalHistoryForm);

      case REASON_STRINGS.REASON_2_1:
        return await this.handleReason2_1();
      case REASON_STRINGS.REASON_2_2:
        return await this.handleReason2_2();

      case REASON_STRINGS.REASON_3_1:
        return await this.handleReason3_1();
      case REASON_STRINGS.REASON_3_2:
        return await this.handleReason3_2();
      case REASON_STRINGS.REASON_3_3:
        return await this.handleReason3_3();
      case REASON_STRINGS.REASON_3_4:
        return await this.handleReason3_4();
      case REASON_STRINGS.REASON_4_1_1 || REASON_STRINGS.REASON_4_1_2:
        return await this.handleReason4_1();
      case REASON_STRINGS.REASON_4_2:
        return await this.handleReason4_2();
      default:
        return [];
    }
  }

  private async handleReason4_2() {
    return RESPONSE_RESULT.RESULT_2_6
  }

  private async handleReason4_1() {
    return RESPONSE_RESULT.RESULT_2_5;
  }

  private async handleReason3_4() {
    return RESPONSE_RESULT.RESULT_2_4
  }

  private async handleReason3_3() {
    return RESPONSE_RESULT.RESULT_2_3;
  }

  private async handleReason3_2() {
    return RESPONSE_RESULT.RESULT_2_2;
  }

  private async handleReason3_1() {
    return RESPONSE_RESULT.RESULT_2_1;
  }

  private async handleReason2_2() {
    return RESPONSE_RESULT.RESULT_4_2;
  }

  private async handleReason2_1() {
    return RESPONSE_RESULT.RESULT_4_1;
  }

  private async handleReason1_6(medicalHistoryForm: GetListFormResponsesByReferenceCodesResponse_FormResponse) {
    const groupSection = medicalHistoryForm.fieldResponses[0];
    const metadata = JSON.parse(groupSection.metadata);
    const question = metadata.groupSections[7];
    const answer = question[3].metadata.value[0];
    if (answer === ANSWER_VALUES.Q25_A || answer === ANSWER_VALUES.Q25_B) {
      return RESPONSE_RESULT.RESULT_1_6;
    }
    return [];
  }

  private async handleReason1_5() {
    return RESPONSE_RESULT.RESULT_1_5;
  }

  private async handleReason1_4() {
    return RESPONSE_RESULT.RESULT_1_3;
  }

  private async handleReason1_3() {
    return RESPONSE_RESULT.RESULT_1_4;
  }

  private async handleReason1_2() {
    return RESPONSE_RESULT.RESULT_1_2;
  }

  private async handleReason1_1(visitId: number) {
    const DEFAULT_PLATFORM_ID = 1;
    const visit = await this.visitRepository
      .findByPlatformIdAndId(DEFAULT_PLATFORM_ID, visitId);
    if (!visit) {
      return [];
    }
    const customerId = visit.customerId;
    const customerInfo = await this.getCustomerInformation(DEFAULT_PLATFORM_ID, customerId);

    if (customerInfo.sex === SEXUAL.FEMALE) {
      return RESPONSE_RESULT.RESULT_1_1;
    }
    return [];
  }

  private async buildConsultationPreventionFormResponse(listResult: string[][]) {
    const uniqueFiles = [...new Set(listResult.flat())];

    if (uniqueFiles.length === 0) {
      return Buffer.alloc(0);
    }

    const pdfBuffers: Buffer[] = [];

    // eslint-disable-next-line no-restricted-syntax
    for (const url of uniqueFiles) {
      try {
        const buffer = await this.fetchPdfAsUint8Array(url);
        pdfBuffers.push(Buffer.from(buffer));
      } catch (error) {
        // Skip failed PDF fetches
      }
    }

    if (pdfBuffers.length === 0) {
      return Buffer.alloc(0);
    }

    return this.mergePdfs(pdfBuffers);
  }

  private async fetchPdfAsUint8Array(url: string): Promise<Uint8Array> {
    const response = await firstValueFrom(
      this.httpService.get<ArrayBuffer>(url, {
        responseType: 'arraybuffer',
      }),
    );

    return new Uint8Array(response.data);
  }

  private async getCustomerInformation(
    platformId: number,
    customerId: number,
  ): Promise<FindCustomerByIdResponse> {
    const request = new FindCustomerByIdRequest({
      platformId,
      customerId,
    });

    const response$ = this.customerClient.findCustomerById(request);

    return await firstValueFrom(response$);
  }

  private async getFormResponse(
    platformId: number,
    referenceCode: number,
    formType: FormType
  ): Promise<GetListFormResponsesByReferenceCodesResponse_FormResponse[] | undefined> {
    const request = new GetListFormResponsesByReferenceCodesRequest({
      platformId,
      referenceCodes: [referenceCode.toString()],
      formType,
    });
    const response$ = this.formClient.getListFormResponsesByReferenceCodes(request);

    const parsed = new GetListFormResponsesByReferenceCodesResponse(
      await firstValueFrom(response$),
    );
    return parsed.formResponses;
  }

}
