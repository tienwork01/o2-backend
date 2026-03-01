import {
  Errors, FORMS,
} from '@n-constants';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { QUEUE_NAME } from '@n-constants/queue.constants';
import { redisTopics } from '@n-constants/redis-topic.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { BaseException } from '@n-exceptions';
import { FormResponseEventPayload } from '@n-modules/form-service/form-response/dto/event.dto';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import {
  GetListFieldResponsesByReferenceCodeAndNameRequest, GetListFieldResponsesByReferenceCodeAndNameResponse,
  GetListFieldsByIdsRequest, GetListFieldsByIdsResponse,
  GetListFormResponsesByReferenceCodesRequest, GetListFormResponsesByReferenceCodesResponse, GetListFormResponsesByReferenceCodesResponse_FormResponse,
  GetOrCreateFieldResponsesByReferenceCodeAndNamesRequest, GetOrCreateFieldResponsesByReferenceCodeAndNamesResponse,
} from '@n-protos/gen/src/protos/form-services_pb';
import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientGrpc, ClientProxy } from '@nestjs/microservices';
import { FormType } from '@prisma/client';
import { Queue } from 'bullmq';
import moment from 'moment';
import { firstValueFrom } from 'rxjs';
import { VisitRepository } from '../visits/visit.repository';
import { FilterFormResponseDto, type FilterFormResponseParams } from './dto/filter-form-responses.dto';
import { FilterFormDto } from './dto/filter-forms.dto';
import { UpdateClinicFieldResponseDto } from './dto/update-field-response.dto';
import { FormResponseRepository } from './form-response.repository';

@Injectable()
export class FormResponseService {
  private customerClient;

  private formClient;

  constructor(
    private readonly formResponseRepository: FormResponseRepository,
    private readonly visitRepository: VisitRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(InjectTokens.FORM_SERVICE) private readonly pubClient: ClientProxy,
    @InjectQueue(QUEUE_NAME.UPSERT_FORM_RESPONSE) private readonly upsertFormResponseQueue: Queue,
    @Inject('CUSTOMER_GRPC_SERVICE') private readonly customerGrpc: ClientGrpc,
    @Inject('FORM_GRPC_SERVICE') private readonly formGrpc: ClientGrpc,
  ) {
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.formClient = this.formGrpc.getService('FormServices');
  }

  async getListForms(platformId: number, filter: FilterFormDto) {
    const result = await this.formResponseRepository.findAllForms(platformId, filter);

    return result;
  }

  async getListFormResponses(platformId: number, filter: FilterFormResponseDto) {
    await this.createDefaultFormResponses(platformId, {
      referenceCode: filter.referenceCode,
      formType: filter.formType,
    });

    const result = await this.formResponseRepository.findAllFormResponses(platformId, {
      ...filter,
    });

    return result;
  }

  async getCurrentFormResponse(platformId: number, filter: FilterFormResponseParams) {
    if (!filter.customerId && !(filter.referenceCode && filter.token)) return null;

    if (filter.token) {
      try {
        await this.jwtService.verifyAsync(filter.token, {
          secret: this.configService.get('app.qrCodeTokenSecret'),
        });
      } catch (err) {
        throw new BaseException(Errors.AUTH.INVALID_TOKEN);
      }
    }

    if (filter.referenceCode) {
      await this.createDefaultFormResponses(platformId, {
        referenceCode: filter.referenceCode,
        formType: filter.formType,
      });
    } else if (filter.customerId) {
      await this.createDefaultFormResponsesByCustomerId(platformId, {
        customerId: filter.customerId,
        formType: filter.formType,
      });
    }

    let sex;
    if (filter.customerId) {
      const findCustomerByIdBody = new FindCustomerByIdRequest(
        {
          platformId,
          customerId: Number(filter.customerId),
        },
      );

      const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

      const customer = new FindCustomerByIdResponse(
        await firstValueFrom(findCustomerById),
      );

      // eslint-disable-next-line default-case
      switch (customer.sex) {
        case 'Nữ':
          sex = 'female';
          break;
        case 'Nam':
          sex = 'male';
          break;
      }
    }

    const result = await this.formResponseRepository.findCurrentFormResponse(platformId, {
      ...filter,
      customerId: filter.referenceCode ? undefined : filter.customerId,
      sex,
    });

    return result;
  }

  async createDefaultFormResponses(platformId: number, filter: FilterFormResponseParams) {
    const findByReferenceCodeAndFormType = await this.formResponseRepository.findFormResponseByReferenceCodeAndFormType(platformId, filter.referenceCode, filter.formType);

    if (findByReferenceCodeAndFormType) return findByReferenceCodeAndFormType;

    await this.formResponseRepository.createDefaultFormResponses(platformId, filter.referenceCode, filter.formType);

    return this.formResponseRepository.findFormResponseByReferenceCodeAndFormType(platformId, filter.referenceCode, filter.formType);
  }

  async updateFieldResponse(platformId: number, data: UpdateClinicFieldResponseDto) {
    const { referenceCode, formType, fields } = data;

    await this.createDefaultFormResponses(platformId, {
      referenceCode,
      formType,
    });

    const findFieldResponsesByIds = await this.formResponseRepository.findFieldResponsesByIds(platformId, referenceCode, fields.map((field) => field.fieldId), true);

    if (data.formType === FormType.MEDICAL_RECORD) {
      const visit = await this.visitRepository.findByPlatformIdAndId(platformId, Number(referenceCode));
      if (visit.isInformationFormFilledByPharmacist) {
        throw new BaseException(Errors.FORM.FORM_FILLED_BY_PHARMACIST_CANNOT_UPDATE);
      }
    }

    if (findFieldResponsesByIds.length !== fields.length) {
      throw new BaseException(Errors.FORM.FIELD_RESPONSE_NOT_FOUND);
    }

    const promises = fields.map(async (field) => {
      const isValidFieldMetadata = await this.formResponseRepository.validateFieldMetadata(platformId, field.fieldId, field.metadata);
      if (!isValidFieldMetadata) {
        throw new BaseException(Errors.FORM.INVALID_FIELD_METADATA);
      }
    });

    await Promise.all(promises);

    const listData = fields.flatMap((field) => {
      const findFieldResponseById = findFieldResponsesByIds?.find((item) => item.fieldId === field.fieldId);

      return [
        {
          id: findFieldResponseById.id,
          metadata: field.metadata,
        },
      ];
    });

    const result = await this.formResponseRepository.updateFieldResponses(platformId, listData);

    const getListFieldsByIdsBody = new GetListFieldsByIdsRequest({
      platformId,
      fieldIds: [...new Set(findFieldResponsesByIds.map((item) => item.field.linkFieldFormIds).flat())],
    });

    const getListFieldsByIds = this.formClient.getListFieldsByIds(getListFieldsByIdsBody);

    const { fields: formFields } = new GetListFieldsByIdsResponse(await firstValueFrom(getListFieldsByIds));

    const createOrUpdateFieldResponsesByReferenceCodeAndNamesBody = new GetOrCreateFieldResponsesByReferenceCodeAndNamesRequest({
      platformId,
      referenceCode,
      fieldNames: ['Loại yếu tố'],
      formType: FormType.INFORMATION_COLLECTION_V2,
    });

    const createOrUpdateFieldResponsesByReferenceCodeAndNames = this.formClient.getOrCreateFieldResponsesByReferenceCodeAndNames(createOrUpdateFieldResponsesByReferenceCodeAndNamesBody);

    const { fieldResponses } = new GetOrCreateFieldResponsesByReferenceCodeAndNamesResponse(await firstValueFrom(createOrUpdateFieldResponsesByReferenceCodeAndNames));

    const dataTransform = fields.reduce((acc: { [key: string]: (typeof findFieldResponsesByIds)[number][] }, field) => {
      const findFieldResponseById = findFieldResponsesByIds?.find((item) => item.fieldId === field.fieldId);
      const fieldIds = (findFieldResponseById?.field?.linkFieldFormIds ?? []).sort((a, b) => a - b);

      if (findFieldResponseById && fieldIds && fieldIds.length > 0) {
        const key = fieldIds.join('-');
        if (!acc[key]) {
          acc[key] = [];
        }
        acc[key].push(findFieldResponseById);
      }

      return acc;
    }, {});

    // Bây giờ fieldClinics sẽ có kiểu FieldInput[]
    const transformedFormFields = Object.entries(dataTransform).flatMap(([key, fieldClinics]: [string, (typeof findFieldResponsesByIds)[number][]]) => {
      const fieldFormIds = key.split('-').map((item) => Number(item));

      return fieldFormIds.map((fieldFormId) => {
        let metadata: { [key: string]: any } = { value: null };
        const fieldForm = formFields.find((item) => item.id === fieldFormId);

        if (!fieldForm) {
          return {
            fieldId: fieldFormId,
            metadata,
          };
        }

        switch (fieldForm.type) {
          case 'SELECT': {
            const fieldChildren = fieldClinics.find((item) => item?.field?.parentId);
            if (fieldChildren) {
              const field = fields.find((item) => item.fieldId === fieldChildren.id);
              metadata = { value: field?.metadata?.value };
              break;
            }

            const field = fields.find((item) => fieldClinics[0]?.field?.id === item.fieldId);
            metadata = { value: field?.metadata?.value };
            break;
          }
          case 'MULTI_SELECT': {
            if (fieldForm.label === 'Thứ tự chăm sóc da ban ngày') {
              // Define type cho single item
              type ProductItem = {
                productType: string;
                productName: string;
                usageTime: ('day' | 'night')[];
                review: string[];
                monthUsage: string;
                dayOrder?: number;
                nightOrder?: number;
              };

              const rawValues: ProductItem | ProductItem[] | undefined = fields.find((item) => item.fieldId === fieldClinics[0]?.field?.id)?.metadata?.value;

              // Kiểm tra và chuyển đổi values thành array
              let values: ProductItem[] = [];

              if (rawValues) {
                // Nếu rawValues là array thì sử dụng trực tiếp, nếu là object thì wrap thành array
                values = Array.isArray(rawValues) ? rawValues : [rawValues];
              }

              if (values && values.length > 0) {
                const filteredValues = values.filter((item) => item.dayOrder !== undefined);

                const sortedValues = filteredValues.sort((a, b) => (a.dayOrder! - b.dayOrder!));

                const productTypes = sortedValues.map((item) => item.productType);

                metadata = { value: productTypes };
              }

              break;
            }

            if (fieldForm.label === 'Thứ tự chăm sóc da ban đêm') {
              // Define type cho single item
              type ProductItem = {
                productType: string;
                productName: string;
                usageTime: ('day' | 'night')[];
                review: string[];
                monthUsage: string;
                dayOrder?: number;
                nightOrder?: number;
              };

              const rawValues: ProductItem | ProductItem[] | undefined = fields.find((item) => item.fieldId === fieldClinics[0]?.field?.id)?.metadata?.value;

              if (rawValues) {
                // Kiểm tra và chuyển đổi values thành array
                const values: ProductItem[] = Array.isArray(rawValues) ? rawValues : [rawValues];

                const filteredValues = values.filter((item) => item.nightOrder !== undefined);

                if (filteredValues.length > 0) {
                  const sortedValues = filteredValues.sort((a, b) => (a.nightOrder! - b.nightOrder!));
                  const productTypes = sortedValues.map((item) => item.productType);
                  metadata = { value: productTypes };
                }
              }

              break;
            }

            const values = fieldClinics
              .flatMap((item) => {
                const field = fields.find((f) => f.fieldId === item.fieldId);

                return field?.metadata?.value;
              }).filter((item) => item && item !== '');
            if (fieldForm.label === 'Ưu tiên điều trị số 1') {
              metadata = { value: values.length > 0 ? [values[0]] : null };
              break;
            }
            if (fieldForm.label === 'Ưu tiên điều trị số 2') {
              metadata = { value: values.length > 1 ? [values[1]] : null };
              break;
            }
            if (fieldForm.label === 'Ưu tiên điều trị số 3') {
              metadata = { value: values.length > 2 ? values.slice(2) : null };
              break;
            }

            metadata = { value: values };
            break;
          }
          case 'GROUP_SECTION':
            if (fieldForm.label === 'Loại yếu tố') {
              const fieldResponse = fieldResponses.find((item) => item.field.label === 'Loại yếu tố');
              let groupSections: { metadata: { [key: string]: any } }[][] = null;
              if (fieldResponse?.metadata && typeof fieldResponse.metadata === 'string') {
                try {
                  const parsed = JSON.parse(fieldResponse.metadata);
                  groupSections = Array.isArray(parsed?.groupSections) ? parsed.groupSections : null;
                } catch (error) {
                  groupSections = null;
                }
              }

              fieldClinics.filter((item) => !item.field.parentId).forEach((item) => {
                const fieldChildren = fieldClinics.filter((f) => (
                  f.field.parentId === item.fieldId
                  || (f?.field?.metadata as any)?.optionItemFieldForm === (item.field.metadata as any)?.optionItemFieldForm
                ));
                const listField = fields.filter((f) => (
                  f.fieldId === item.fieldId
                  || fieldChildren.map((fc) => fc.fieldId).includes(f.fieldId)
                ));
                const fieldValues = listField?.flatMap((field) => (
                  Array.isArray(field?.metadata?.value) ? field?.metadata?.value : [field?.metadata?.value]
                )).flat();
                groupSections = groupSections?.map((groupSection) => {
                  if (groupSection[1]?.metadata?.value === (item?.field?.metadata as any)?.optionItemFieldForm) {
                    return [
                      groupSection[0],
                      groupSection[1],
                      {
                        metadata: {
                          value: null,
                        },
                      },
                      {
                        metadata: {
                          value: fieldValues,
                        },
                      },
                    ];
                  }
                  return groupSection;
                });
              });
              metadata = { groupSections };
              break;
            }
            break;
          case 'GROUP_ITEMS':
            if (fieldForm.label === 'Loại sản phẩm') {
              const groupItems: { metadata: { [key: string]: any } }[][] = [];
              const rawValues: ProductItem | ProductItem[] | undefined = fields.find((item) => item.fieldId === fieldClinics[0]?.field?.id)?.metadata?.value;

              // Define type cho single item
              type ProductItem = {
                productType: string;
                productName: string;
                usageTime: ('day' | 'night')[];
                review: string[];
                monthUsage: string;
                rating: number;
              };

              // Kiểm tra và chuyển đổi values thành array
              let values: ProductItem[] = [];

              if (rawValues) {
                // Nếu rawValues là array thì sử dụng trực tiếp, nếu là object thì wrap thành array
                values = Array.isArray(rawValues) ? rawValues : [rawValues];
              }

              const field = formFields.find((item) => item.id === fieldFormId);
              const options = JSON.parse(field?.metadata)?.items?.[0]?.metadata?.options as string[];

              options.forEach((option) => {
                const items = values?.filter((item) => item.productType === option);
                if (items && items.length > 0) {
                  items.forEach((item) => {
                    groupItems.push([
                      {
                        metadata: { value: option },
                      },
                      {
                        metadata: { value: item.productName },
                      },
                      {
                        metadata: { value: item.usageTime.map((i) => (i === 'day' ? 'Sáng' : 'Tối')).join(', ') },
                      },
                      {
                        metadata: { value: item.monthUsage ? `${item.monthUsage} tháng` : '' },
                      },
                      {
                        metadata: { value: item.rating ? [...(item.review || []), `${item.rating} sao`] : (item.review || []) },
                      },
                    ]);
                  });
                } else {
                  groupItems.push([
                    {
                      metadata: { value: option },
                    },
                    {
                      metadata: { value: null },
                    },
                    {
                      metadata: { value: null },
                    },
                    {
                      metadata: { value: null },
                    },
                    {
                      metadata: { value: null },
                    },
                  ]);
                }
              });

              metadata = { groupItems };
            }
            break;
          default:
            metadata = { value: null };
            break;
        }

        return {
          fieldId: fieldFormId,
          metadata,
        };
      });
    });

    await this.upsertFormResponseQueue.add(redisTopics.UPSERT_FORM_RESPONSE, {
      referenceCode: String(referenceCode),
      formType: FormType.INFORMATION_COLLECTION_V2,
      fields: transformedFormFields,
      publishedAt: Date.now(),
    } as FormResponseEventPayload);

    const isInformationFormFilled = await this.formResponseRepository.checkFormByReferenceCode(
      platformId,
      String(referenceCode),
    );
    if (isInformationFormFilled) {
      await this.visitRepository.updateIsInformationFormFilledV2(platformId, Number(referenceCode), true);
    }

    // Sync vitals from INFORMATION_COLLECTION_V2 to OUTPATIENT_MEDICAL_RECORD_V2 in form-service
    await this.syncVitalsToOutpatient(platformId, String(referenceCode));

    return result;
  }

  async createDefaultFormResponsesByCustomerId(platformId: number, filter: FilterFormResponseParams) {
    const fourteenDaysAgo = moment().tz(TIMEZONE_VN).clone().subtract(14, 'days')
      .startOf('day')
      .toDate();
    const findByReferenceCodeAndFormType = await this.formResponseRepository.findFormResponseByCustomerIdAndFormType(platformId, Number(filter.customerId), filter.formType, fourteenDaysAgo);

    if (findByReferenceCodeAndFormType) return findByReferenceCodeAndFormType;

    await this.formResponseRepository.createDefaultFormResponsesByCustomerId(platformId, Number(filter.customerId), filter.formType);

    return this.formResponseRepository.findFormResponseByCustomerIdAndFormType(platformId, Number(filter.customerId), filter.formType, fourteenDaysAgo);
  }

  async updateFieldResponseByCustomerId(platformId: number, data: UpdateClinicFieldResponseDto) {
    const { customerId, fields } = data;

    const findFieldResponsesByIds = await this.formResponseRepository.findFieldResponsesByCustomerIdAndIds(platformId, Number(customerId), fields.map((field) => field.fieldId), true);

    if (findFieldResponsesByIds.length !== fields.length) {
      throw new BaseException(Errors.FORM.FIELD_RESPONSE_NOT_FOUND);
    }
    if (data.formType === FormType.MEDICAL_RECORD) {
      const latestActiveVisit = await this.visitRepository
        .findLatestActiveVisitByCustomerId(platformId, Number(customerId));
      if (latestActiveVisit?.isInformationFormFilledByPharmacist) {
        throw new BaseException(Errors.FORM.FORM_FILLED_BY_PHARMACIST_CANNOT_UPDATE);
      }
    }
    const promises = fields.map(async (field) => {
      const isValidFieldMetadata = await this.formResponseRepository.validateFieldMetadata(platformId, field.fieldId, field.metadata);
      if (!isValidFieldMetadata) {
        throw new BaseException(Errors.FORM.INVALID_FIELD_METADATA);
      }
    });

    await Promise.all(promises);

    const listData = fields.flatMap((field) => {
      const findFieldResponseById = findFieldResponsesByIds?.find((item) => item.fieldId === field.fieldId);

      return [
        {
          id: findFieldResponseById.id,
          metadata: field.metadata,
        },
      ];
    });

    const result = await this.formResponseRepository.updateFieldResponses(platformId, listData);

    return result;
  }

  private async syncVitalsToOutpatient(platformId: number, referenceCode: string) {
    try {
      const createDefaultRequest = new GetOrCreateFieldResponsesByReferenceCodeAndNamesRequest({
        platformId,
        referenceCode,
        fieldNames: [],
        formType: FormType.OUTPATIENT_MEDICAL_RECORD_V2,
      });

      await firstValueFrom(this.formClient.getOrCreateFieldResponsesByReferenceCodeAndNames(createDefaultRequest));
    } catch (error) {
      // Ignore creation errors (e.g., already exists)
    }

    // Get form responses for both INFORMATION_COLLECTION_V2 and OUTPATIENT_MEDICAL_RECORD_V2 via gRPC
    const [informationCollectionFormResponses, outpatientFormResponses] = await Promise.all([
      this.getFormResponsesByReferenceCodeAndFormType(platformId, referenceCode, FormType.INFORMATION_COLLECTION_V2),
      this.getFormResponsesByReferenceCodeAndFormType(platformId, referenceCode, FormType.OUTPATIENT_MEDICAL_RECORD_V2),
    ]);

    // Extract field responses by form name
    const vitalsFieldResponses = this.extractFieldResponsesByFormName(informationCollectionFormResponses, FORMS.VITALS_FORM);
    const outpatientExamFieldResponses = this.extractFieldResponsesByFormName(outpatientFormResponses, FORMS.OUTPATIENT_MEDICAL_EXAM_FORM);
    const affectingFactorFieldResponses = this.extractFieldResponsesByFormName(informationCollectionFormResponses, FORMS.INFLUENCING_FACTORS_FORM);
    const outpatientMedicalHistoryFieldResponses = this.extractFieldResponsesByFormName(outpatientFormResponses, FORMS.OUTPATIENT_MEDICAL_HISTORY_FORM);

    const canSyncVitals = vitalsFieldResponses.length && outpatientExamFieldResponses.length;
    const canSyncAffectingFactors = affectingFactorFieldResponses.length && outpatientMedicalHistoryFieldResponses.length;

    if (!canSyncVitals && !canSyncAffectingFactors) {
      return;
    }

    const syncPayload: { fieldLabel: string; referenceCode: string; metadata: any }[] = [];

    if (canSyncVitals) {
      const vitalsMetadataByLabel = new Map<string, any>();
      vitalsFieldResponses.forEach((fieldResponse) => {
        const label = fieldResponse.field?.label;
        if (label) {
          vitalsMetadataByLabel.set(label, this.parseMetadata(fieldResponse.metadata));
        }
      });

      const vitalsPayload = outpatientExamFieldResponses.reduce((acc, fieldResponse) => {
        const label = fieldResponse.field?.label;
        if (!label || !fieldResponse.fieldLabel) {
          return acc;
        }

        const metadata = vitalsMetadataByLabel.get(label) ?? this.findMetadataByPartialLabel(vitalsFieldResponses, label);
        if (!metadata) {
          return acc;
        }

        acc.push({
          fieldLabel: fieldResponse.fieldLabel,
          referenceCode,
          metadata,
        });

        return acc;
      }, [] as { fieldLabel: string; referenceCode: string; metadata: any }[]);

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
        if (!targetLabel || !fieldResponse.fieldLabel) {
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
            fieldLabel: fieldResponse.fieldLabel,
            referenceCode,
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
            fieldLabel: fieldResponse.fieldLabel,
            referenceCode,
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
            fieldLabel: fieldResponse.fieldLabel,
            referenceCode,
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
            fieldLabel: fieldResponse.fieldLabel,
            referenceCode,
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
            fieldLabel: fieldResponse.fieldLabel,
            referenceCode,
            metadata: {
              value: detail === '' ? null : `Không ${detail}`,
            },
          });
          return acc;
        }

        acc.push({
          fieldLabel: fieldResponse.fieldLabel,
          referenceCode,
          metadata: {
            value,
          },
        });

        return acc;
      }, [] as { fieldLabel: string; referenceCode: string; metadata: any }[]);

      syncPayload.push(...affectingFactorsPayload);
    }

    if (syncPayload.length) {
      await this.updateFieldResponsesByLabels(platformId, referenceCode, syncPayload);
    }
  }

  private async getFormResponsesByReferenceCodeAndFormType(platformId: number, referenceCode: string, formType: FormType) {
    const request = new GetListFormResponsesByReferenceCodesRequest({
      platformId,
      referenceCodes: [referenceCode],
      formType,
    });

    const response = this.formClient.getListFormResponsesByReferenceCodes(request);
    const parsed = new GetListFormResponsesByReferenceCodesResponse(await firstValueFrom(response));

    return parsed.formResponses || [];
  }

  private extractFieldResponsesByFormName(
    formResponses: GetListFormResponsesByReferenceCodesResponse_FormResponse[],
    formName: string,
  ) {
    const targetForm = formResponses.find((fr) => fr.form?.name === formName);
    if (!targetForm) {
      return [];
    }

    return (targetForm.fieldResponses || []).map((fr) => ({
      fieldLabel: fr.field?.label || '',
      metadata: fr.metadata || '',
      field: {
        label: fr.field?.label || '',
      },
    }));
  }

  private findMetadataByPartialLabel(
    fieldResponses: Array<{ field?: { label?: string }; metadata?: string }>,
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

    return matchedFieldResponse ? this.parseMetadata(matchedFieldResponse.metadata) : null;
  }

  private extractAffectingFactorValues(
    fieldResponses: Array<{ field?: { label?: string }; metadata?: string }>,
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

  private async updateFieldResponsesByLabels(
    platformId: number,
    referenceCode: string,
    syncPayload: Array<{ fieldLabel: string; referenceCode: string; metadata: any }>,
  ) {
    // Get form responses for OUTPATIENT_MEDICAL_RECORD_V2 to get form response ids
    const outpatientFormResponses = await this.getFormResponsesByReferenceCodeAndFormType(
      platformId,
      referenceCode,
      FormType.OUTPATIENT_MEDICAL_RECORD_V2,
    );

    if (!outpatientFormResponses || outpatientFormResponses.length === 0) {
      return;
    }

    // Get unique field labels
    const fieldLabels = [...new Set(syncPayload.map((item) => item.fieldLabel))];

    // Get field response ids for each field label via gRPC
    const fieldResponseIdsMap = new Map<string, number>();

    for (const fieldLabel of fieldLabels) {
      try {
        const request = new GetListFieldResponsesByReferenceCodeAndNameRequest({
          platformId,
          referenceCodes: [referenceCode],
          fieldName: fieldLabel,
        });

        const response = this.formClient.getListFieldResponsesByReferenceCodeAndName(request);
        const parsed = new GetListFieldResponsesByReferenceCodeAndNameResponse(await firstValueFrom(response));

        if (!parsed.fieldResponses || parsed.fieldResponses.length === 0) {
          continue;
        }

        const outpatientFormResponseIds = new Set(
          outpatientFormResponses.map((fr) => fr.id),
        );

        const outpatientFieldResponse = parsed.fieldResponses.find((fr) => {
          return fr.field?.label === fieldLabel;
        });

        if (outpatientFieldResponse?.id) {
          fieldResponseIdsMap.set(fieldLabel, outpatientFieldResponse.id);
        }
      } catch (error) {
        // Ignore errors for individual field lookups
        console.error(`Error getting field response for ${fieldLabel}:`, error);
      }
    }

    const updatePayload = syncPayload
      .map((item) => {
        const fieldResponseId = fieldResponseIdsMap.get(item.fieldLabel);
        if (!fieldResponseId) {
          return null;
        }

        return {
          id: fieldResponseId,
          metadata: item.metadata,
        };
      })
      .filter((item) => item !== null) as Array<{ id: number; metadata: any }>;

    if (updatePayload.length === 0) {
      return;
    }
    const formResponseId = outpatientFormResponses[0]?.id;

    if (!formResponseId) {
      return;
    }

    this.pubClient.emit('sync-vitals-to-outpatient-v2', {
      platformId,
      referenceCode,
      formResponseId,
      fieldResponses: updatePayload.map((item) => ({
        fieldResponseId: item.id,
        metadata: item.metadata,
      })),
    });
  }
}
