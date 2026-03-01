import { CategoryRepository } from '../categories/categories.repository';
import {
  CHECKUP_FORM_FIELDS,
  Errors, FIELDS, FORMS
} from '@n-constants';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { redisTopics } from '@n-constants/redis-topic.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { FormResponseEventPayload } from '@n-modules/clinic-service/form-response/dto/event.dto';
import { FindStaffByIdRequest, FindStaffByIdResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import {
  GetListVisitIdHistoryByCustomerIdRequest,
  GetListVisitIdHistoryByCustomerIdResponse,
  GetVisitByIdRequest,
  GetVisitByIdResponse,
  UpdateAdviceNurseInServiceWalletRequest,
  UpdateCheckupFormFileUrlRequest,
  UpdateIsFormFilledRequest,
  UpdateIsFormFilledResponse,
  UpdateIsInformationFormFilledByPharmacistRequest,
  UpdateStaffRequest,
  UpdateVisitClinicalInfoRequest,
} from '@n-protos/gen/src/protos/clinic-services_pb';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { UpdateIntegratedPrescriptionAppointmentInfoRequest, UpdateIntegratedPrescriptionMedicalInfoRequest } from '@n-protos/gen/src/protos/integration-services_pb';
import { UpdateAdviceNurseRequest } from '@n-protos/gen/src/protos/order-services_pb';
import { CreateDiagnosisAndSymptomLogRequest } from '@n-protos/gen/src/protos/report-services_pb';
import { UploadFileRequest, UploadFileResponse } from '@n-protos/gen/src/protos/upload-services_pb';
import { maskString } from '@n-utils';
import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientGrpc, ClientProxy } from '@nestjs/microservices';
import { CategoryType, FieldType, FormServiceFieldResponse, FormType } from '@prisma/client';
import { Queue } from 'bullmq';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { CreatorInfo } from './dto/creator-info.dto';
import { FilterFormResponseDto, FilterLatestFormResponseParams } from './dto/filter-form-responses.dto';
import { FilterFormDto } from './dto/filter-forms.dto';
import { UpdateFieldResponsesDto } from './dto/update-field-response.dto';
import { FormResponseRepository } from './form-response.repository';
import { GenerateCheckupFormPdfService } from './generate-checkup-form-pdf.service';
import { FeatureFlagsService } from '@n-modules/shared-service/feature-flags/feature-flags.service';
import { PharmacistFormUpdateSseEventPayload, PharmacistFormUpdateSseEventType } from './dto/sse-event.dto';
import { findLatestFormResponseWithValue, FormResponse } from '@n-utils/form-data';

@Injectable()
export class FormResponseService implements OnModuleInit {
  private clinicClient;

  private authGrpcClient;

  private reportGrpcClient;

  private orderGrpcClient;

  private integrationGrpcClient;

  private customerGrpcClient;

  private uploadGrpcClient;

  /**
   * Deep compare two metadata objects
   * Handles different key orders by comparing values recursively
   */
  private deepEqualMetadata(obj1: any, obj2: any): boolean {
    // Same reference or both are the same primitive value
    if (obj1 === obj2) return true;

    // Handle null/undefined
    if (obj1 == null || obj2 == null) return obj1 === obj2;

    // Handle arrays
    if (Array.isArray(obj1) && Array.isArray(obj2)) {
      if (obj1.length !== obj2.length) return false;
      for (let i = 0; i < obj1.length; i++) {
        if (!this.deepEqualMetadata(obj1[i], obj2[i])) return false;
      }
      return true;
    }

    // One is array, the other is not
    if (Array.isArray(obj1) || Array.isArray(obj2)) return false;

    // Handle objects
    if (typeof obj1 === 'object' && typeof obj2 === 'object') {
      const keys1 = Object.keys(obj1).sort();
      const keys2 = Object.keys(obj2).sort();

      if (keys1.length !== keys2.length) return false;

      for (let i = 0; i < keys1.length; i++) {
        const key = keys1[i];
        if (!keys2.includes(key)) return false;
        if (!this.deepEqualMetadata(obj1[key], obj2[key])) return false;
      }

      return true;
    }

    // Primitives
    return obj1 === obj2;
  }

  constructor(
    private readonly formResponseRepository: FormResponseRepository,
    private readonly generateCheckupFormPdfService: GenerateCheckupFormPdfService,
    private readonly featureFlagsService: FeatureFlagsService,
    private readonly categoryRepository: CategoryRepository,
    @Inject(InjectTokens.CLINIC_SERVICE) private readonly pubClient: ClientProxy,
    @Inject('CLINIC_GRPC_SERVICE') private readonly clinicGrpc: ClientGrpc,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject('REPORT_GRPC_SERVICE') private readonly reportGrpc: ClientGrpc,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
    @Inject('INTEGRATION_GRPC_SERVICE') private readonly integrationGrpc: ClientGrpc,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('UPLOAD_GRPC_SERVICE') private readonly uploadGrpc: ClientGrpc,
    @InjectQueue('visit') private visitQueue: Queue,

  ) { }

  onModuleInit() {
    this.clinicClient = this.clinicGrpc.getService('ClinicServices');
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    this.reportGrpcClient = this.reportGrpc.getService('ReportServices');
    this.orderGrpcClient = this.orderGrpc.getService('OrderServices');
    this.integrationGrpcClient = this.integrationGrpc.getService('IntegrationServices');
    this.customerGrpcClient = this.customerGrpc.getService('CustomerServices');
    this.uploadGrpcClient = this.uploadGrpc.getService('UploadServices');
  }

  async getListForms(platformId: number, filter: FilterFormDto) {
    const result = await this.formResponseRepository.findAllForms(platformId, filter);

    return result;
  }

  async getListFormResponses(creatorUser: GetUserDto, filter: FilterFormResponseDto) {
    const result = await this.formResponseRepository.findAllFormResponses(creatorUser.platformId, {
      ...filter,
    });

    return result;
  }

  async findLatestFormResponse(platformId: number, filter: FilterLatestFormResponseParams) {
    const { currentVisitId } = filter;

    const allVisitIds = await this.getVisitIdsOfCustomer(platformId, filter.customerId) ?? [];

    const visitIds = !currentVisitId ? allVisitIds : allVisitIds.filter((visitId) => visitId <= currentVisitId);

    const formResponses = await this.formResponseRepository.findAllFormsByNameAndVisitId(platformId, filter.formType, visitIds);

    // const latestFormResponse = formResponses.sort((a, b) => Number(b.referenceCode) - Number(a.referenceCode))
    //   .find((formRes) => formRes.fieldResponses.some((fieldRes) => (fieldRes.metadata as { value: any })?.value));

    const latestFormWithValue = findLatestFormResponseWithValue(formResponses as FormResponse[]);

    if (!latestFormWithValue) {
      return null;
    }

    return this.formResponseRepository.findAllFormResponses(platformId, { referenceCode: latestFormWithValue.referenceCode, formType: filter.formType });
  }

  async createDefaultFormResponses(creatorUser: CreatorInfo, filter: FilterFormResponseDto) {
    const findByReferenceCodeAndFormType = await this.formResponseRepository.findFormResponseByReferenceCodeAndFormType(creatorUser.platformId, filter.referenceCode, filter.formType);

    if (findByReferenceCodeAndFormType) {
      throw new BaseException(Errors.FORM.FORM_RESPONSE_ALREADY_EXISTS);
    }

    const visitIds: number[] = [];
    const customerId = await this.getCustomerIdByFormReferenceCode(creatorUser.platformId, filter.referenceCode);

    if (filter.formType === FormType.INFORMATION_COLLECTION || filter.formType === FormType.INFORMATION_COLLECTION_V2 || filter.formType === FormType.MEDICAL_RECORD) {
      const foundVisitIds = await this.getVisitIdsOfCustomer(creatorUser.platformId, customerId);

      visitIds.push(...foundVisitIds);
    }

    const result = await this.formResponseRepository.createDefaultFormResponses(creatorUser, filter.referenceCode, filter.formType, visitIds);

    if (filter.formType === FormType.INFORMATION_COLLECTION_V2) {
      this.pubClient.emit<number, FormResponseEventPayload>(redisTopics.UPDATE_CLINIC_FORM_RESPONSE, {
        customerId,
        referenceCode: String(filter.referenceCode),
      });
    }
    return result;
  }

  async updateFieldResponse(creatorUser: CreatorInfo, data: UpdateFieldResponsesDto) {
    const titleIds = creatorUser.titleIds || [];
    let isPharmacist = false;
    const platformId = creatorUser.platformId;

    if (titleIds.length) {
      isPharmacist = await this.categoryRepository.checkCategoriesExistenceByName(titleIds, platformId, CategoryType.title, 'dược sĩ');
    }

    const { formResponseId, fields } = data;

    const findFormResponseById = await this.formResponseRepository.findFormResponseById(platformId, formResponseId);

    if (!findFormResponseById) {
      throw new BaseException(Errors.FORM.FORM_RESPONSE_NOT_FOUND);
    }

    const findFieldResponsesByIds = await this.formResponseRepository.findFieldResponsesByIds(platformId, [formResponseId], fields.map((field) => field.fieldId), true);

    if (findFieldResponsesByIds.length !== fields.length) {
      throw new BaseException(Errors.FORM.FIELD_RESPONSE_NOT_FOUND);
    }

    const CLINIC_PROGRESS_FIELD_RESPONSE_ID = findFieldResponsesByIds?.find((one) => one.field.label === FIELDS.PROGRESS)?.id;
    const CLINIC_STAGE_FIELD_RESPONSE_ID = findFieldResponsesByIds?.find((one) => one.field.label === FIELDS.STAGE)?.id;
    const DIAGNOSIS_FIELD_RESPONSE_ID = findFieldResponsesByIds?.find((one) => one.field.label === FIELDS.DIAGNOSIS)?.id;

    const MAIN_SYMPTOM_FIELD_RESPONSE_ID = findFieldResponsesByIds?.find((one) => one.field.label === FIELDS.MAIN_SYMPTOM)?.id;
    const ADVICE_NURSE_FIELD_RESPONSE_ID = findFieldResponsesByIds?.find((one) => one.field.label === FIELDS.ADVICE_NURSE)?.id;
    const ADVICE_FIELD_RESPONSE_ID = findFieldResponsesByIds?.find((one) => one.field.label === FIELDS.ADVICE)?.id;
    const APPOINTMENT_DATE_FIELD_RESPONSE_ID = findFieldResponsesByIds?.find((one) => one.field.label === FIELDS.RE_EXAMINATION_DATE)?.id;

    const promises = fields.map(async (field) => {
      const isValidFieldMetadata = await this.formResponseRepository.validateFieldMetadata(platformId, field.fieldId, field.metadata);
      if (!isValidFieldMetadata) {
        throw new BaseException(Errors.FORM.INVALID_FIELD_METADATA);
      }
    });

    await Promise.all(promises);

    const linkedFieldIds = findFieldResponsesByIds.filter((one) => (one.field.metadata as { linkFieldId: number })?.linkFieldId)
      .map((one) => (one.field.metadata as { linkFieldId: number })?.linkFieldId);

    let linkFieldResponses: FormServiceFieldResponse[];

    const isSyncEnabled = this.featureFlagsService.isEnabled('sync-information-collection-v2-to-outpatient-v2');
    if (linkedFieldIds.length) {
      if (isSyncEnabled && findFormResponseById.form.type === FormType.INFORMATION_COLLECTION_V2) {
        try {
          await this.createDefaultFormResponses(creatorUser, {
            referenceCode: findFormResponseById.referenceCode,
            formType: FormType.OUTPATIENT_MEDICAL_RECORD_V2,
          });
        } catch (error) {
          // Ignore error if form response already exists
        }

        const outpatientFormResponses = await this.formResponseRepository.findFormResponsesByReferenceCodeAndFormType(
          platformId,
          findFormResponseById.referenceCode,
          FormType.OUTPATIENT_MEDICAL_RECORD_V2,
        );

        linkFieldResponses = await this.formResponseRepository.findFieldResponsesByIds(
          platformId,
          outpatientFormResponses.map((one) => one.id),
          linkedFieldIds,
          false,
        );
      } else {
        const listFormResponses = await this.formResponseRepository.findFormResponsesByReferenceCode(platformId, findFormResponseById.referenceCode);

        linkFieldResponses = await this.formResponseRepository.findFieldResponsesByIds(platformId, listFormResponses.map((one) => one.id), linkedFieldIds, false);
      }
    }

    const listData = fields.flatMap((field) => {
      const findFieldResponseById = findFieldResponsesByIds?.find((item) => item.fieldId === field.fieldId);

      const linkedFieldId = (findFieldResponseById.field.metadata as { linkFieldId: number })?.linkFieldId;

      const linkFieldResponseId = linkFieldResponses?.find((one) => one.fieldId === linkedFieldId)?.id;

      // Normalize metadata before updating
      const normalizedMetadata = this.formResponseRepository.normalizeMetadata(field.metadata);

      if (linkFieldResponseId) {
        return [{
          id: findFieldResponseById.id,
          metadata: normalizedMetadata,
        }, {
          id: linkFieldResponseId,
          metadata: normalizedMetadata,
        }];
      }
      return [
        {
          id: findFieldResponseById.id,
          metadata: normalizedMetadata,
        },
      ];
    });

    const result = await this.formResponseRepository.updateFieldResponses(creatorUser.platformId, listData);

    if (findFormResponseById.form.name === FORMS.DOCTOR_FORM) {
      const diagnosisValue = (listData?.find((one) => one.id === DIAGNOSIS_FIELD_RESPONSE_ID)?.metadata as { value: any })?.value;
      const symptomValue = (listData?.find((one) => one.id === MAIN_SYMPTOM_FIELD_RESPONSE_ID)?.metadata as { value: any })?.value;

      const findVisitBody = new GetVisitByIdRequest({
        platformId: 1,
        id: Number(findFormResponseById.referenceCode),
      });

      const findVisit = this.clinicClient.getVisitById(findVisitBody);

      const findVisitResponse = new GetVisitByIdResponse(await firstValueFrom(findVisit));

      if (!findVisitResponse) {
        throw new BaseException(Errors.CLINIC.VISIT_NOT_FOUND);
      }

      if (!findVisitResponse.staffId && creatorUser.id && isPharmacist) {
        const getStaffByIdBody = new FindStaffByIdRequest({
          platformId: creatorUser.platformId,
          staffIds: [creatorUser.id],
        });

        const getStaffById = this.authGrpcClient.findStaffById(getStaffByIdBody);

        const { staffs } = new FindStaffByIdResponse(await firstValueFrom(getStaffById));

        const updateStaffBody = new UpdateStaffRequest({
          platformId: platformId,
          id: Number(findFormResponseById.referenceCode),
          staffId: staffs[0].staffId,
          staffName: staffs[0].staffName,
          staffLegalName: staffs[0].staffLegalName,
        });

        const updateStaff = this.clinicClient.updateStaff(updateStaffBody);

        await firstValueFrom(updateStaff);
      }

      const request = new CreateDiagnosisAndSymptomLogRequest({
        platformId: platformId,
        visitId: Number(findFormResponseById.referenceCode),
        diagnosis: Array.isArray(diagnosisValue) ? diagnosisValue : [diagnosisValue],
        symptom: Array.isArray(symptomValue) ? symptomValue : [symptomValue],
      });

      await firstValueFrom(this.reportGrpcClient.createDiagnosisAndSymptomLog(request));

      // update integrated prescription
      const updateIntegratedPrescriptionRequest = new UpdateIntegratedPrescriptionMedicalInfoRequest({
        platformId: platformId,
        visitId: Number(findFormResponseById.referenceCode),
        diagnosis: Array.isArray(diagnosisValue) ? diagnosisValue.join(', ') : diagnosisValue,
      });

      await firstValueFrom(this.integrationGrpcClient.updateIntegratedPrescriptionMedicalInfo(updateIntegratedPrescriptionRequest));
    }

    if (findFormResponseById.form.name === FORMS.APPOINTMENT_INFO) {
      const appointmentDateValue = (listData?.find((one) => one.id === APPOINTMENT_DATE_FIELD_RESPONSE_ID)?.metadata as { value: any })?.value;
      const adviceValue = (listData?.find((one) => one.id === ADVICE_FIELD_RESPONSE_ID)?.metadata as { value: any })?.value;

      // update integrated prescription
      const updateIntegratedPrescriptionRequest = new UpdateIntegratedPrescriptionAppointmentInfoRequest({
        platformId: platformId,
        visitId: Number(findFormResponseById.referenceCode),
        appointmentDate: appointmentDateValue,
        advice: Array.isArray(adviceValue) ? adviceValue.join(', ') : adviceValue,

      });

      await firstValueFrom(this.integrationGrpcClient.updateIntegratedPrescriptionAppointmentInfo(updateIntegratedPrescriptionRequest));
    }

    if (listData?.find((one) => one.id === CLINIC_PROGRESS_FIELD_RESPONSE_ID) || listData?.find((one) => one.id === CLINIC_STAGE_FIELD_RESPONSE_ID)) {
      const progressValue = (listData?.find((one) => one.id === CLINIC_PROGRESS_FIELD_RESPONSE_ID)?.metadata as { value: any })?.value;
      const stageValue = (listData?.find((one) => one.id === CLINIC_STAGE_FIELD_RESPONSE_ID)?.metadata as { value: any })?.value;
      await firstValueFrom(this.clinicClient.updateVisitClinicalInfo(new UpdateVisitClinicalInfoRequest({
        platformId: platformId,
        visitId: Number(findFormResponseById.referenceCode),
        progresses: progressValue || [],
        stages: stageValue ? [stageValue] : [],
      })));
    }

    if (listData?.find((one) => one.id === ADVICE_NURSE_FIELD_RESPONSE_ID)) {
      const adviceNurse = (listData?.find((one) => one.id === ADVICE_NURSE_FIELD_RESPONSE_ID)?.metadata as { value: any })?.value ?? '';
      await Promise.all([
        firstValueFrom(this.orderGrpcClient.updateAdviceNurse(new UpdateAdviceNurseRequest({
          platformId: platformId,
          visitId: Number(findFormResponseById.referenceCode),
          adviceNurse,
        }))),
        firstValueFrom(this.clinicClient.updateAdviceNurseInServiceWallet(new UpdateAdviceNurseInServiceWalletRequest({
          platformId: platformId,
          visitId: Number(findFormResponseById.referenceCode),
          adviceNurse,
        }))),
      ]);
    }

    if (
      findFormResponseById.form.type === FormType.CHECKUP_RESULT ||
      findFormResponseById.form.type === FormType.INFORMATION_COLLECTION ||
      findFormResponseById.form.type === FormType.INFORMATION_COLLECTION_V2 ||
      findFormResponseById.form.type === FormType.CHECKUP_RESULT_V2
    ) {
      await this.visitQueue.add('visit', { platformId: platformId, referenceCode: findFormResponseById.referenceCode, formType: findFormResponseById.form.type });
    }

    if (findFormResponseById.form.type === FormType.INFORMATION_COLLECTION_V2) {
      await this.syncVitalsToOutpatient(creatorUser, findFormResponseById.referenceCode);

      // Filter out fields that haven't changed
      const vitalsLabels = new Set<string>([
        'Nhịp thở',
        'Nhiệt độ',
        'Nhịp tim',
        'Huyết áp',
        'Cân nặng (kg)',
        'Chiều cao (cm)',
        'Mạch',
      ]);

      const listDataToUpdate = listData.filter((newData) => {
        // Check if this is a main field response
        const existingFieldResponse = findFieldResponsesByIds.find((fr) => fr.id === newData.id);
        if (existingFieldResponse) {
          const label = existingFieldResponse.field?.label;
          // Skip vitals fields from "Chỉ số sinh hiệu" form
          if (label && vitalsLabels.has(label)) {
            return false;
          }

          return !this.deepEqualMetadata(existingFieldResponse.metadata, newData.metadata);
        }

        // Check if this is a linked field response
        if (linkFieldResponses && linkFieldResponses.length > 0) {
          const existingLinkFieldResponse = linkFieldResponses.find((fr) => fr.id === newData.id);
          if (existingLinkFieldResponse) {
            return !this.deepEqualMetadata(existingLinkFieldResponse.metadata, newData.metadata);
          }
        }

        // If field not found in either, include it for update (shouldn't happen normally)
        return true;
      });

      if (listDataToUpdate.length === 0) {
        // No changes, return existing data
        return result;
      }

      if (creatorUser.id && isPharmacist && listDataToUpdate.length > 0) {
        await firstValueFrom(this.clinicClient.updateIsInformationFormFilledByPharmacist(new UpdateIsInformationFormFilledByPharmacistRequest({
          platformId: platformId,
          visitId: Number(findFormResponseById.referenceCode),
          isInformationFormFilledByPharmacist: true,
        })));
        console.log("Tôi đã gửi event từ form-response.service.ts");

        this.pubClient.emit<number, PharmacistFormUpdateSseEventPayload>(redisTopics.PHARMACIST_FORM_UPDATE_SSE, {
          type: PharmacistFormUpdateSseEventType.PHARMACIST_FORM_UPDATED,
          platformId: platformId,
          visitId: Number(findFormResponseById.referenceCode),
          referenceCode: findFormResponseById.referenceCode,
          timestamp: new Date(),
        });
      }
    }
    return result;
  }

  async getListFormResponsesByReferenceCodes(platformId: number, referenceCodes: string[], formType: FormType) {
    return await this.formResponseRepository.findAllFormResponses(platformId, {
      referenceCode: referenceCodes[0],
      formType
    });
  }

  async getMedicalRecordByReferenceCode(platformId: number, referenceCode: string) {
    return this.formResponseRepository.findMedicalRecordByReferenceCode(platformId, referenceCode);
  }

  async updateVisitIsCheckupFormFilled(platformId: number, referenceCode: string, formType: FormType) {
    const formResponses = await this.formResponseRepository.findAllFormResponses(platformId, {
      referenceCode,
      formType,
    });

    const fields = formResponses?.filter((formResponse) => formResponse.form.name !== FORMS.VITALS_FORM).flatMap((formResponse) => formResponse.fieldResponses.map((fieldResponse) => {
      const field = formResponse.form.fields.find((one) => one.id === fieldResponse.fieldId);

      return {
        type: field.type,
        fieldId: field.id,
        fieldResponseId: fieldResponse.formResponseId,
        metadata: fieldResponse.metadata,
      };
    }));

    const isFormFilled = fields.some((field) => {
      if (field.type !== FieldType.GROUP_ITEMS) {
        const value = (field.metadata as { value: any })?.value || '';

        const isChecked = (field.metadata as { isChecked: boolean })?.isChecked;

        const isImportant = (field.metadata as { isImportant: boolean })?.isImportant;

        return isChecked || isImportant || (value && (Array.isArray(value) ? value.length > 0 : value?.trim() !== ''));
      }

      const metadata = field.metadata as { groupItems: { metadata: { value: any } }[][] };
      return Array.isArray(metadata?.groupItems) &&
        metadata.groupItems.some((group) =>
          group.slice(1).some((item) => {
            const value = item?.metadata?.value;
            return value !== null && value !== undefined &&
              (Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim() !== '');
          }));
    });

    const updateIsFormFilledBody = new UpdateIsFormFilledRequest({
      platformId,
      id: Number(referenceCode),
      isFormFilled,
      type: formType,
    });

    const updateIsFormFilled = this.clinicClient.updateIsFormFilled(updateIsFormFilledBody);

    const updateIsCheckupFormFilledResponse = new UpdateIsFormFilledResponse(await firstValueFrom(updateIsFormFilled));

    return updateIsCheckupFormFilledResponse;
  }

  async getReExaminationDatesByReferenceCodes(platformId: number, referenceCodes: string[]) {
    const result = await this.formResponseRepository.findReExaminationDatesByReferenceCodes(platformId, referenceCodes);

    const reExaminationDates = result.map((item) => {
      const metadata = item.metadata as { value: string };
      return {
        reExaminationDate: metadata?.value ?? null,
      };
    });

    return reExaminationDates;
  }

  async getListFieldResponsesByReferenceCodeAndName(platformId: number, referenceCodes: string[], fieldName: string) {
    return this.formResponseRepository.findFieldResponsesByReferenceCodeAndName(platformId, referenceCodes, fieldName);
  }

  private async getCustomerIdByFormReferenceCode(platformId: number, referenceCode: string) {
    const findVisitBody = new GetVisitByIdRequest({
      platformId: 1,
      id: Number(referenceCode),
    });

    const findVisit = this.clinicClient.getVisitById(findVisitBody);

    const findVisitResponse = new GetVisitByIdResponse(await firstValueFrom(findVisit));

    return findVisitResponse.customerId;
  }

  private async getVisitIdsOfCustomer(platformId: number, customerId: number) {
    const getListVisitIdHistoryByCustomerIdBody = new GetListVisitIdHistoryByCustomerIdRequest({
      platformId,
      customerId: Number(customerId),
    });

    const getListVisitIdHistoryByCustomerId = this.clinicClient.getListVisitIdHistoryByCustomerId(getListVisitIdHistoryByCustomerIdBody);

    const getListVisitIdHistoryByCustomerIdResponse = new GetListVisitIdHistoryByCustomerIdResponse(await firstValueFrom(getListVisitIdHistoryByCustomerId));

    return getListVisitIdHistoryByCustomerIdResponse.visitIds;
  }

  async getOrCreateFieldResponsesByReferenceCodeAndNames(platformId: number, referenceCode: string, fieldNames: string[], formType: FormType) {
    if (!fieldNames || !fieldNames.length) return [];

    try {
      await this.createDefaultFormResponses({ platformId }, {
        referenceCode,
        formType,
      });
      // eslint-disable-next-line no-empty
    } catch (error) { }

    return this.formResponseRepository.findFieldResponsesByReferenceCodeAndNames(platformId, referenceCode, fieldNames);
  }

  async saveCheckupFormPdf(platformId: number, referenceCode: string) {
    const getVisitByIdRequest = new GetVisitByIdRequest({
      platformId,
      id: Number(referenceCode),
    });

    const getVisitByIdResponse = new GetVisitByIdResponse(await firstValueFrom(this.clinicClient.getVisitById(getVisitByIdRequest)));

    if (!getVisitByIdResponse.isCheckupFormFilledV2) {
      return;
    }

    const findCustomerByIdRequest = new FindCustomerByIdRequest({
      platformId,
      customerId: getVisitByIdResponse.customerId,
    });

    const findCustomerByIdResponse = new FindCustomerByIdResponse(await firstValueFrom(this.customerGrpcClient.findCustomerById(findCustomerByIdRequest)));

    const formResponses = await this.formResponseRepository.findAllFormResponses(platformId, {
      referenceCode,
      formType: FormType.CHECKUP_RESULT_V2,
    });

    const fieldsResponses = formResponses.flatMap((formResponse) => formResponse.fieldResponses).sort((a, b) => a.fieldId - b.fieldId);

    const checkupFields = Object.entries(CHECKUP_FORM_FIELDS).reduce((acc, [key, value]) => {
      const fieldResponse = key === 'frequencyOfCheckupAfterFirstMonths' ?
        fieldsResponses.reverse().find((field) => field.field.label === value) :

        fieldsResponses.find((field) => field.field.label === value);
      const fieldValue = key !== 'products'
        ? (fieldResponse?.metadata as { value: any })?.value
        : (fieldResponse?.metadata as { groupItems: any })?.groupItems;

      // Convert undefined to empty string for strings, empty array for arrays
      let normalizedValue = fieldValue;
      if (fieldValue === undefined || fieldValue === null) {
        if (key === 'causeOfAcne' || key === 'products' || key === 'orderOfDayCare' || key === 'orderOfNightCare') {
          normalizedValue = [];
        } else {
          normalizedValue = '';
        }
      }

      return {
        ...acc,
        [key]: normalizedValue,
      };
    }, {});

    // Helper function to check if value is empty
    const isEmpty = (value: any): boolean => {
      if (value === undefined || value === null || value === '') {
        return true;
      }
      if (Array.isArray(value) && value.length === 0) {
        return true;
      }
      if (typeof value === 'string' && value.trim() === '') {
        return true;
      }
      return false;
    };

    // Check if there's any meaningful checkup data to generate PDF
    // If only customer info exists without any checkup data, skip PDF generation
    const hasCheckupData = Object.entries(checkupFields).some(([, value]) => {
      return !isEmpty(value);
    });

    // If no checkup data exists, skip PDF generation
    if (!hasCheckupData) {
      return;
    }

    const data = {
      customerId: findCustomerByIdResponse.id || '',
      customerName: findCustomerByIdResponse.name || '',
      customerPhone: maskString('*', 3, findCustomerByIdResponse.phone, 3) || '',
      customerEmail: findCustomerByIdResponse.email || '',
      customerAddress: [findCustomerByIdResponse.address, findCustomerByIdResponse.ward, findCustomerByIdResponse.district, findCustomerByIdResponse.province].filter(Boolean).join(', ') || '',
      customerSex: findCustomerByIdResponse.sex || '',
      customerBirthday: findCustomerByIdResponse.birth ? moment.parseZone(new Date(findCustomerByIdResponse.birth)).tz(TIMEZONE_VN).format('DD/MM/YYYY') : '',
      customerOccupation: findCustomerByIdResponse.occupation || '',
      ...checkupFields,
    };

    try {
      const pdfBuffer = await this.generateCheckupFormPdfService.generateCheckupFormPdf(data);

      const uploadFileRequest = new UploadFileRequest({
        filename: `checkup-${referenceCode}.pdf`,
        file: new Uint8Array(pdfBuffer),
        mimetype: 'application/pdf',
        path: 'checkup-pdf',
      });

      const result = new UploadFileResponse(await firstValueFrom(this.uploadGrpcClient.uploadFile(uploadFileRequest)));

      await firstValueFrom(this.clinicClient.updateCheckupFormFileUrl(new UpdateCheckupFormFileUrlRequest({
        platformId,
        id: Number(referenceCode),
        url: result.result,
      })));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error generating or uploading checkup form pdf for visit:', referenceCode, error);
    }
  }

  private async syncVitalsToOutpatient(creatorUser: CreatorInfo, referenceCode: string) {
    try {
      await this.createDefaultFormResponses(creatorUser, {
        referenceCode,
        formType: FormType.OUTPATIENT_MEDICAL_RECORD_V2,
      });
    } catch (error) {
      // Ignore creation errors (e.g., already exists)
      console.log(error);
    }

    const [
      vitalsFieldResponses,
      outpatientExamFieldResponses,
      affectingFactorFieldResponses,
      outpatientMedicalHistoryFieldResponses,
    ] = await Promise.all([
      this.formResponseRepository.findFieldResponsesByReferenceCodeAndForm(
        creatorUser.platformId,
        referenceCode,
        {
          name: FORMS.VITALS_FORM,
          type: FormType.INFORMATION_COLLECTION_V2,
        },
      ),
      this.formResponseRepository.findFieldResponsesByReferenceCodeAndForm(
        creatorUser.platformId,
        referenceCode,
        {
          type: FormType.OUTPATIENT_MEDICAL_RECORD_V2,
          name: FORMS.OUTPATIENT_MEDICAL_EXAM_FORM,
        },
      ),
      this.formResponseRepository.findFieldResponsesByReferenceCodeAndForm(
        creatorUser.platformId,
        referenceCode,
        {
          name: FORMS.INFLUENCING_FACTORS_FORM,
          type: FormType.INFORMATION_COLLECTION_V2,
        },
      ),
      this.formResponseRepository.findFieldResponsesByReferenceCodeAndForm(
        creatorUser.platformId,
        referenceCode,
        {
          type: FormType.OUTPATIENT_MEDICAL_RECORD_V2,
          name: FORMS.OUTPATIENT_MEDICAL_HISTORY_FORM,
        },
      ),
    ]);

    const canSyncVitals = vitalsFieldResponses.length && outpatientExamFieldResponses.length;
    const canSyncAffectingFactors = affectingFactorFieldResponses.length && outpatientMedicalHistoryFieldResponses.length;

    if (!canSyncVitals && !canSyncAffectingFactors) {
      return;
    }

    const syncPayload: { id: number; metadata: any }[] = [];

    if (canSyncVitals) {
      const vitalsMetadataByLabel = new Map<string, any>();
      vitalsFieldResponses.forEach((fieldResponse) => {
        const label = fieldResponse.field?.label;
        if (label) {
          vitalsMetadataByLabel.set(label, fieldResponse.metadata);
        }
      });

      const vitalsPayload = outpatientExamFieldResponses.reduce((acc, fieldResponse) => {
        const label = fieldResponse.field?.label;
        if (!label) {
          return acc;
        }

        const metadata = vitalsMetadataByLabel.get(label) ?? this.findMetadataByPartialLabel(vitalsFieldResponses, label);
        if (!metadata) {
          return acc;
        }

        acc.push({
          id: fieldResponse.id,
          metadata,
        });

        return acc;
      }, [] as { id: number; metadata: any }[]);

      syncPayload.push(...vitalsPayload);
    }

    if (canSyncAffectingFactors) {
      const affectingFactorValues = this.extractAffectingFactorValues(affectingFactorFieldResponses);

      const affectingFactorsLabelMapping = new Map<string, string>([
        [this.normalizeLabel('Tiền sử bệnh của gia đình'), this.normalizeLabel('Tiền sử mụn trong gia đình (ba mẹ, anh chị em ruột)')],
        [this.normalizeLabel('Tiền sử bệnh dị ứng'), this.normalizeLabel('Tiền sử dị ứng/kích ứng')],
        [this.normalizeLabel('Tiền sử bệnh của bản thân'), this.normalizeLabel('Bệnh lý kèm theo')],
      ]);

      const affectingFactorsPayload = outpatientMedicalHistoryFieldResponses.reduce((acc, fieldResponse) => {
        const targetLabel = this.normalizeLabel(fieldResponse.field?.label ?? '');
        if (!targetLabel) {
          return acc;
        }

        const sourceLabel = affectingFactorsLabelMapping.get(targetLabel);
        if (!sourceLabel) {
          return acc;
        }

        const value = affectingFactorValues.get(sourceLabel);
        if (value === undefined) {
          return acc;
        }
        const onlyKhong = /^không$/iu;
        const khongWithPrefixPunct = /^không\s*[-,]\s*.+$/iu;
        if (onlyKhong.test(value) || khongWithPrefixPunct.test(value)) {
          acc.push({
            id: fieldResponse.id,
            metadata: {
              value: null,
            },
          });
          return acc;
        }

        const onlyCo = /^có$/iu;
        const coWithPrefixPunct = /^có\s*[-,]\s*(.+)$/iu;
        const coStartsWithSpace = /^có\s+(.+)$/iu;

        if (onlyCo.test(value)) {
          acc.push({
            id: fieldResponse.id,
            metadata: {
              value: ' ',
            },
          });
          return acc;
        }

        let m = value !== null ? value.match(coWithPrefixPunct) : false;
        if (m) {
          const detail = m[1].trim();
          acc.push({
            id: fieldResponse.id,
            metadata: {
              value: detail === '' ? ' ' : detail,
            },
          });
          return acc;
        }

        m = value !== null ? value.match(coStartsWithSpace) : false;
        if (m) {
          const detail = m[1].trim();
          acc.push({
            id: fieldResponse.id,
            metadata: {
              value: detail === '' ? ' ' : detail.toLowerCase(),
            },
          });
          return acc;
        }

        const khongStartsWithSpace = /^không\s+(.+)$/iu;
        m = value !== null ? value.match(khongStartsWithSpace) : null;
        if (m) {
          const detail = m[1].trim();
          acc.push({
            id: fieldResponse.id,
            metadata: {
              value: detail === '' ? null : `Không ${detail}`,
            },
          });
          return acc;
        }

        acc.push({
          id: fieldResponse.id,
          metadata: {
            value,
          },
        });

        return acc;
      }, [] as { id: number; metadata: any }[]);

      syncPayload.push(...affectingFactorsPayload);
    }

    if (syncPayload.length) {
      await this.formResponseRepository.updateFieldResponses(creatorUser.platformId, syncPayload);
    }
  }

  private findMetadataByPartialLabel(
    fieldResponses: (FormServiceFieldResponse & { field?: { label?: string | null } })[],
    targetLabel: string,
  ) {
    const normalizedTarget = this.normalizeLabel(targetLabel);
    if (!normalizedTarget) {
      return null;
    }

    const matchedFieldResponse = fieldResponses.find((fieldResponse) => {
      const label = fieldResponse.field?.label;
      if (!label) {
        return false;
      }

      return this.normalizeLabel(label).includes(normalizedTarget);
    });

    return matchedFieldResponse?.metadata ?? null;
  }

  private extractAffectingFactorValues(
    fieldResponses: (FormServiceFieldResponse & { field?: { label?: string | null } })[],
  ) {
    const valuesByLabel = new Map<string, string>();

    const groupSections = fieldResponses
      .map((fieldResponse) => this.parseGroupSections(fieldResponse?.metadata))
      .find((sections) => Array.isArray(sections) && sections.length);

    if (!groupSections) {
      return valuesByLabel;
    }

    groupSections.forEach((section) => {
      const factorLabel = this.extractGroupSectionLabel(section);
      const formattedValue = this.formatGroupSectionValue(this.extractGroupSectionValue(section));

      const normalizedLabel = this.normalizeLabel(factorLabel);

      if (!normalizedLabel) {
        return;
      }

      valuesByLabel.set(normalizedLabel, formattedValue ?? null);
    });

    return valuesByLabel;
  }

  private parseGroupSections(metadata: any) {
    const parsed = this.parseMetadata<{ groupSections?: any; hiddenDisplay?: any }>(metadata);
    const sections = parsed?.groupSections ?? parsed?.hiddenDisplay;

    if (!sections || !Array.isArray(sections)) {
      return null;
    }

    return sections;
  }

  private parseMetadata<T>(metadata: any): T | null {
    if (!metadata) {
      return null;
    }

    if (typeof metadata === 'string') {
      try {
        return JSON.parse(metadata) as T;
      } catch (error) {
        return null;
      }
    }

    if (typeof metadata === 'object') {
      return metadata as T;
    }

    return null;
  }

  private extractGroupSectionLabel(section: any) {
    if (!section) {
      return null;
    }

    if (Array.isArray(section)) {
      const label = section?.[1]?.metadata?.value;
      return typeof label === 'string' ? label : null;
    }

    if (typeof section === 'object') {
      if (typeof section?.dependentFactor === 'string') {
        return section.dependentFactor;
      }

      if (typeof section?.metadata?.dependentFactor === 'string') {
        return section.metadata.dependentFactor;
      }
    }

    return null;
  }

  private extractGroupSectionValue(section: any) {
    if (!section) {
      return null;
    }

    if (Array.isArray(section)) {
      return section.slice(2).map((item) => item?.metadata?.value);
    }

    if (typeof section === 'object') {
      return section.selectedValues
        ?? section.metadata?.selectedValues
        ?? section.metadata?.value
        ?? section.value
        ?? null;
    }

    return null;
  }

  private formatGroupSectionValue(value: any) {
    const flattened = this.flattenGroupSectionValue(value);

    if (!flattened.length) {
      return null;
    }

    return flattened.join(', ');
  }

  private flattenGroupSectionValue(value: any): string[] {
    if (value === undefined || value === null) {
      return [];
    }

    if (Array.isArray(value)) {
      return value.flatMap((item) => this.flattenGroupSectionValue(item));
    }

    if (typeof value === 'object') {
      if ('value' in value) {
        return this.flattenGroupSectionValue((value as { value: any }).value);
      }

      if ('selectedValues' in value) {
        return this.flattenGroupSectionValue((value as { selectedValues: any }).selectedValues);
      }

      if ('metadata' in value) {
        return this.flattenGroupSectionValue((value as { metadata: any }).metadata);
      }

      return [];
    }

    const normalized = String(value).trim();
    return normalized ? [normalized] : [];
  }

  private normalizeLabel(label: string) {
    return label?.trim().toLowerCase() ?? '';
  }
}
