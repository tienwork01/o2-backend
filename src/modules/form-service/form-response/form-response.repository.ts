import { FIELDS, FORMS, SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import {
  FieldType, FormType, Prisma, UserType,
} from '@prisma/client';
import { FilterFormResponseDto } from './dto/filter-form-responses.dto';
import { FilterFormDto } from './dto/filter-forms.dto';
import { CreatorInfo } from './dto/creator-info.dto';

@Injectable()
export class FormResponseRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  /**
   * Normalize metadata: convert empty string "" or empty array [] to null
   * Filter out empty strings from value arrays
   */
  normalizeMetadata(metadata: Prisma.JsonValue | null | undefined): Prisma.JsonValue | null {
    if (metadata === null || metadata === undefined) {
      return null;
    }

    // Handle empty string
    if (metadata === '') {
      return null;
    }

    // Handle empty array
    if (Array.isArray(metadata)) {
      if (metadata.length === 0) {
        return null;
      }
      // Recursively normalize array items and filter out null values
      const normalized = metadata
        .map((item) => this.normalizeMetadata(item as Prisma.JsonValue))
        .filter((item) => item !== null);
      return normalized.length === 0 ? null : normalized;
    }

    // Handle objects
    if (typeof metadata === 'object' && metadata !== null) {
      const normalized: any = {};

      for (const key in metadata) {
        const value = metadata[key];

        // Handle value property specifically - filter out empty strings from arrays
        if (key === 'value') {
          if (value === '') {
            normalized[key] = null;
          } else if (Array.isArray(value)) {
            // Filter out empty strings and null values from array
            // First pass: filter out empty strings and null
            let filteredArray = value.filter((item) => item !== '' && item !== null && item !== undefined);

            // Second pass: normalize each item recursively (in case of nested structures)
            filteredArray = filteredArray
              .map((item) => {
                // If item is a simple string, return as is
                if (typeof item === 'string') {
                  return item;
                }
                // Otherwise, normalize recursively
                const normalizedItem = this.normalizeMetadata(item as Prisma.JsonValue);
                return normalizedItem;
              })
              .filter((item) => {
                // Remove null, undefined, and empty strings after normalization
                return item !== null && item !== undefined && item !== '';
              });

            if (filteredArray.length === 0) {
              normalized[key] = null;
            } else {
              normalized[key] = filteredArray;
            }
          } else {
            normalized[key] = this.normalizeMetadata(value as Prisma.JsonValue);
          }
        } else {
          // Recursively normalize other properties (including nested metadata objects)
          normalized[key] = this.normalizeMetadata(value as Prisma.JsonValue);
        }
      }

      return normalized;
    }

    return metadata;
  }

  async findAllForms(platformId: number, filter: FilterFormDto) {
    const { formType } = filter;

    const result = await this.prismaService.formServiceForm.findMany({
      where: {
        platformId,
        ...(formType && { type: { in: formType } }),
      },
      include: {
        fields: {
          where: {
            isActive: true,
          },
        },
      },
    });

    return result;
  }

  async findAllFormResponses(platformId: number, filter: FilterFormResponseDto) {
    const { referenceCode, formType } = filter;

    const fieldResponses = await this.prismaService.formServiceFormResponse.findMany({
      where: {
        platformId,
        ...(referenceCode && { referenceCode }),
        form: {
          AND: {
            type: formType,
            isActive: true,
          },
        },
      },
      select: {
        fieldResponses: {
          select: {
            fieldId: true,
          },
        },
      },
    });

    const fieldIds = fieldResponses.flatMap((response) => response.fieldResponses.map((fr) => fr.fieldId));

    const result = await this.prismaService.formServiceFormResponse.findMany({
      where: {
        platformId,
        ...(referenceCode && { referenceCode }),
        form: {
          AND: {
            type: formType,
            isActive: true,
          },
        },
      },
      include: {
        fieldResponses: {
          include: {
            field: {
              select: {
                label: true,
              },
            },
          },
        },
        form: {
          include: {
            fields: {
              where: {
                id: { in: fieldIds },
              },
            },
          },
        },
      },
    });

    return result;
  }

  async findFormResponsesByReferenceCode(platformId: number, referenceCode: string) {
    const result = await this.prismaService.formServiceFormResponse.findMany({
      where: {
        platformId,
        referenceCode,
      },
    });

    return result;
  }

  async findFormResponsesByReferenceCodeAndFormType(platformId: number, referenceCode: string, formType: FormType) {
    const result = await this.prismaService.formServiceFormResponse.findMany({
      where: {
        platformId,
        referenceCode,
        form: {
          type: formType,
          isActive: true,
        },
      },
    });

    return result;
  }

  async findFormResponsesByReferenceCodes(platformId: number, referenceCodes: string[], formType: FormType) {
    const result = await this.prismaService.formServiceFormResponse.findMany({
      where: {
        platformId,
        referenceCode: {
          in: referenceCodes,
        },
        form: {
          type: formType,
          isActive: true,
        },
      },
      include: {
        fieldResponses: {
          select: {
            field: {
              select: {
                label: true,
              },
            },
            metadata: true,
          },
        },
        form: {
          select: {
            name: true,
          },
        },
      },
    });

    return result;
  }

  async findMedicalRecordByReferenceCode(platformId: number, referenceCode: string) {
    return this.prismaService.formServiceFormResponse.findMany({
      where: {
        platformId,
        referenceCode,
        userType: UserType.STAFF,
        form: {
          type: FormType.MEDICAL_RECORD,
          isActive: true,
        },
      },
      orderBy: { createdAt: SortOrder.DESC },
    });
  }

  async findFormResponseByReferenceCodeAndFormType(platformId: number, referenceCode: string, formType: FormType) {
    return await this.prismaService.formServiceFormResponse.findFirst({
      where: {
        platformId,
        referenceCode,
        form: {
          type: formType,
          isActive: true,
        },
      },
    });
  }

  async findFieldResponsesByReferenceCodeAndForm(
    platformId: number,
    referenceCode: string,
    formCondition: Prisma.FormServiceFormWhereInput,
  ) {
    return this.prismaService.formServiceFieldResponse.findMany({
      where: {
        platformId,
        response: {
          referenceCode,
          form: {
            ...formCondition,
            isActive: true,
          },
        },
      },
      include: {
        field: {
          select: {
            id: true,
            label: true,
          },
        },
        response: {
          select: {
            id: true,
          },
        },
      },
    });
  }

  async createDefaultFormResponses(creatorUser: CreatorInfo, referenceCode: string, formType: FormType, visitIds: number[]) {
    const listForms = await this.txHost.tx.formServiceForm.findMany({
      where: {
        platformId: creatorUser.platformId,
        type: formType,
        isActive: true,
      },
      include: {
        fields: {
          where: {
            isActive: true,
          },
        },
      },
    });

    return this.txHost.withTransaction(async () => {
      try {
        const createFormResponsesBody = listForms.map((form) => ({
          formId: form.id,
          platformId: creatorUser.platformId,
          referenceCode,
          userType: UserType.STAFF,
          createdById: creatorUser.id,
          createdByName: creatorUser.name,
        }));

        const createFormResponse = await this.txHost.tx.formServiceFormResponse.createManyAndReturn({
          data: createFormResponsesBody,
          include: {
            form: {
              select: {
                name: true,
                createdAt: true,
              },
            },
          },
        });

        const promises = createFormResponse.map(async (formResponse) => {
          const listField = await this.txHost.tx.formServiceField.findMany({
            where: {
              formId: formResponse.formId,
            },
            select: {
              id: true,
              label: true,
              type: true,
              metadata: true,
            },
          });

          return {
            formResponseId: formResponse.id,
            formName: formResponse.form.name,
            createdAt: formResponse.createdAt,
            listField,
          };
        });

        const listFormResponseIdsWithFieldIds = await Promise.all(promises);

        const createFieldResponsesBodyPromise = listFormResponseIdsWithFieldIds.map(async (formResponse) => {
          if (formResponse.formName === FORMS.VITALS_FORM) {
            const previousFormResponses = await this.txHost.tx.formServiceFormResponse.findMany({
              where: {
                form: {
                  name: FORMS.VITALS_FORM,
                },
                referenceCode: {
                  in: visitIds?.map((visitId) => visitId.toString())?.filter((one) => one !== referenceCode),
                },
              },
              include: {
                fieldResponses: {
                  include: {
                    field: {
                      select: {
                        label: true,
                      },
                    },
                  },
                },
              },
            });

            const latestFormResponse = previousFormResponses.sort((a, b) => Number(b.referenceCode) - Number(a.referenceCode))
              .find((formRes) => formRes.fieldResponses.some((fieldRes) => (fieldRes.metadata as { value: any })?.value));

            return formResponse.listField.map((field) => ({
                platformId: creatorUser.platformId,
                formResponseId: formResponse.formResponseId,
                fieldId: field.id,
                metadata: this.normalizeMetadata(latestFormResponse?.fieldResponses.find((fr) => fr.field?.label === field.label)?.metadata) || { value: null },
            }));
          }

          if (formResponse.formName === FORMS.DOCTOR_FORM) {
            const previousFormResponses = await this.txHost.tx.formServiceFormResponse.findMany({
              where: {
                form: {
                  name: FORMS.DOCTOR_FORM,
                },
                referenceCode: {
                  in: visitIds?.map((visitId) => visitId.toString())?.filter((one) => one !== referenceCode),
                },
                fieldResponses: {
                  some: {
                    field: {
                      label: FIELDS.STAGE,
                    },
                  },
                },
              },
              include: {
                fieldResponses: {
                  include: {
                    field: {
                      select: {
                        label: true,
                      },
                    },
                  },
                },
              },
            });

            const latestFormResponse = previousFormResponses.sort((a, b) => Number(b.referenceCode) - Number(a.referenceCode))
              .find((formRes) => formRes.fieldResponses.some((fieldRes) => (fieldRes.metadata as { value: any })?.value));

            return formResponse.listField.map((field) => ({
                platformId: creatorUser.platformId,
                formResponseId: formResponse.formResponseId,
                fieldId: field.id,
                metadata: this.normalizeMetadata(latestFormResponse?.fieldResponses.find((fr) => fr.field?.label === field.label && field.label === FIELDS.STAGE)?.metadata) || { value: null },
            }));
          }

          return Promise.all(formResponse.listField.map(async (field) => {
            let metadata: Prisma.JsonValue | null = null;

            const fieldMetadata = field.metadata as {
              items: {
                metadata: {
                  options: string[]
                }

              }[]

              groups: {
                metadata: {
                  sections: {
                    group: string,
                    options: string[]
                  }[]
                }
              }[]
            };

            if (field.type === FieldType.GROUP_ITEMS) {
              metadata = {
                groupItems:
                  fieldMetadata?.items?.[0]?.metadata?.options?.map((option) =>
                    [{ metadata: { value: option === '' ? null : option } }, ...Array.from({ length: (fieldMetadata?.items?.length ?? 1) - 1 }, () => ({ metadata: { value: null } }))]),
              };
              metadata = this.normalizeMetadata(metadata);
            }

            if (field.type === FieldType.GROUP_SECTION) {
              metadata = {
                groupSections:
                  fieldMetadata?.groups?.[1]?.metadata?.sections?.flatMap((section) => section?.options?.map((option, index) =>
                    [{ metadata: { value: index === 0 ? (section.group === '' ? null : section.group) : null } }, { metadata: { value: option === '' ? null : option } }, ...Array.from({ length: (fieldMetadata?.groups?.length ?? 2) - 2 }, () => ({ metadata: { value: null } }))])),
              };
              metadata = this.normalizeMetadata(metadata);
            }

            if (typeof field.metadata === 'object' && 'linkFieldId' in field.metadata && 'linkFormId' in field.metadata) {
              const linkFormResponse = await this.prismaService.formServiceFormResponse.findFirst({
                where: {
                  formId: field.metadata.linkFormId as number,
                  referenceCode,
                },
              });

              if (linkFormResponse) {
                const value = (await this.prismaService.formServiceFieldResponse.findFirst({
                  where: {
                    fieldId: field.metadata?.linkFieldId as number,
                    formResponseId: linkFormResponse?.id,
                  },
                }))?.metadata;

                if (value) metadata = this.normalizeMetadata(value);
              }
            }

            return {
              platformId: creatorUser.platformId,
              formResponseId: formResponse.formResponseId,
              fieldId: field.id,
              metadata: this.normalizeMetadata(metadata),
            };
          }));
        });

        const createFieldResponsesBody = await Promise.all(createFieldResponsesBodyPromise);

        await this.txHost.tx.formServiceFieldResponse.createMany({
          data: createFieldResponsesBody.flat(),
        });

        return createFormResponse;
      } catch (error) {
        if (error.code === 'P2002') {
          // When transaction is aborted, use prismaService instead of txHost.tx
          // because the transaction cannot execute queries after an error
          const existingFormResponses = await this.prismaService.formServiceFormResponse.findMany({
            where: {
              platformId: creatorUser.platformId,
              referenceCode,
              form: {
                type: formType,
                isActive: true,
              },
            },
            include: {
              form: {
                select: {
                  name: true,
                  createdAt: true,
                },
              },
              fieldResponses: true,
            },
          });

          if (existingFormResponses.length > 0) {
            return existingFormResponses;
          }
        }
        throw error;
      }
    });
  }

  async findFormById(platformId: number, formId: number) {
    return this.prismaService.formServiceForm.findFirst({
      where: {
        platformId,
        id: formId,
      },
    });
  }

  async findFormResponseById(platformId: number, formResponseId: number) {
    return this.prismaService.formServiceFormResponse.findFirst({
      where: {
        platformId,
        id: formResponseId,
      },
      include: {
        form: true,
      },
    });
  }

  async findFieldResponse(platformId: number, formResponseId: number, fieldId: number) {
    return this.prismaService.formServiceFieldResponse.findFirst({
      where: {
        platformId,
        formResponseId,
        fieldId,
      },
    });
  }

  async findFieldResponsesByIds(platformId: number, formResponseIds: number[], fields: number[], includeField = false) {
    const result = await this.prismaService.formServiceFieldResponse.findMany({
      where: {
        platformId,
        formResponseId: {
          in: formResponseIds,
        },
        fieldId: {
          in: fields,
        },
      },
      include: {
        field: includeField,
      },
    });

    return result;
  }

  async updateFieldResponses(
    platformId: number,
    listData: { id: number; metadata: Prisma.JsonValue }[],
  ) {
    const promises = listData.map((data) => {
      // Normalize metadata before updating to ensure empty strings are filtered out
      const normalizedMetadata = this.normalizeMetadata(data.metadata);

      return this.prismaService.formServiceFieldResponse.update({
        where: {
          platformId,
          id: data.id,
        },
        data: {
          metadata: normalizedMetadata,
        },
      });
    });

    const result = await Promise.all(promises);
    return result;
  }

  async validateFieldMetadata(platformId: number, fieldId: number, metadata: Prisma.JsonValue) {
    const field = await this.prismaService.formServiceField.findFirst({
      where: {
        id: fieldId,
        platformId,
        ...allRecordsCondition,
      },
    });

    const { type } = field;

    switch (type) {
      case FieldType.CHECKBOX_TEXT:
        metadata = metadata as { isChecked: boolean; value: string };
        if (typeof metadata.isChecked !== 'boolean') {
          return false;
        }
        break;
      case FieldType.GROUP:
        metadata = metadata as {
          items: {
            label: string, type: FieldType, metadata: Prisma.JsonValue,
          }[]
        };
        if (!Array.isArray(metadata.items)) {
          return false;
        }
        break;
      case FieldType.MULTI_SELECT:
        metadata = metadata as { value: string[] };
        if (metadata.value !== null && !Array.isArray(metadata.value)) {
          return false;
        }
        break;
      case FieldType.TEXT:
        metadata = metadata as { value: string };
        if (metadata.value !== null && typeof metadata.value !== 'string' && typeof metadata.value !== 'number') {
          return false;
        }
        break;
      case FieldType.NUMBER:
        metadata = metadata as { value: number };
        if (metadata.value !== null && typeof metadata.value !== 'number') {
          return false;
        }
        break;
      default:
        return true;
    }

    return true;
  }

  // MOBILE
  async findReExaminationDatesByReferenceCodes(platformId: number, referenceCodes: string[]) {
    const query = await this.prismaService.kysely
      .with('targetForms', (db) =>
        db.selectFrom('formServiceFormResponses')
          .select('id')
          .where('platformId', '=', platformId)
          .where('referenceCode', 'in', referenceCodes))
      .selectFrom('formServiceFieldResponses as fieldResponses')
      .innerJoin('targetForms as tf', 'fieldResponses.responseId', 'tf.id')
      .leftJoin('formServiceFields as fields', 'fields.id', 'fieldResponses.fieldId')
      .select('fieldResponses.metadata')
      .where('fields.label', '=', FIELDS.RE_EXAMINATION_DATE)
      .execute();

    return query;
  }

  async findFieldResponsesByReferenceCodeAndName(platformId: number, referenceCodes: string[], fieldName: string) {
    if (!referenceCodes || referenceCodes.length === 0) {
      return [];
    }

    return this.prismaService.formServiceFieldResponse.findMany({
      where: {
        platformId,
        response: {
          referenceCode: {
            in: referenceCodes,
          },
        },
        field: {
          label: fieldName,
        },
      },
      select: {
        id: true,
        metadata: true,
        response: {
          select: {
            referenceCode: true,
          },
        },
        field: {
          select: {
            label: true,
          },
        },
      },
    });
  }

  async findFieldByAndName(platformId: number, name: string) {
    return this.prismaService.formServiceField.findFirst({
      where: {
        platformId,
        label: name,
      },
    });
  }

  async findAllFormsByNameAndVisitId(platformId: number, formType: FormType, visitIds: number[]) {
    return this.prismaService.formServiceFormResponse.findMany({
      where: {
        platformId,
        form: {
          type: formType,
        },
        referenceCode: {
          in: visitIds?.map((visitId) => visitId.toString()),
        },
      },
      include: {
        fieldResponses: {
          select: {
            metadata: true,
            field: {
              select: {
                type: true,
              },
            },
          },
        },
      },
    });
  }

  async findFieldResponsesByReferenceCodeAndNames(platformId: number, referenceCode: string, fieldNames: string[]) {
    return this.prismaService.formServiceFieldResponse.findMany({
      where: {
        platformId,
        response: {
          referenceCode,
        },
        field: {
          label: {
            in: fieldNames,
          },
        },
      },
      select: {
        id: true,
        metadata: true,
        response: {
          select: {
            referenceCode: true,
          },
        },
        field: {
          select: {
            label: true,
          },
        },
      },
    });
  }

  async getListFieldResponseByReferenceCodeAndFormType(
    platformId: number,
    referenceCode: string,
    formType: FormType,
    fieldIds: number[],
  ) {
    const result = await this.prismaService.formServiceFieldResponse.findMany({
      where: {
        platformId,
        fieldId: {
          in: fieldIds,
        },
        response: {
          referenceCode,
          form: {
            type: formType,
          },
        },
      },
      include: {
        field: true,
      },
    });

    return result;
  }

  async getVisitIsInformationFormFilledByPharmacist(platformId: number, visitId: number): Promise<boolean> {
    const visit = await this.prismaService.clinicServiceVisit.findFirst({
      where: {
        platformId,
        id: visitId,
      },
      select: {
        isInformationFormFilledByPharmacist: true,
      },
    });

    return visit?.isInformationFormFilledByPharmacist ?? false;
  }
}
