import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import {
  ClinicFormType,
  ClinicFieldType,
  Prisma,
} from '@prisma/client';
import { sql } from 'kysely';
import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres';
import { FilterFormDto } from './dto/filter-forms.dto';
import { FilterFormResponseDto, type FilterFormResponseParams } from './dto/filter-form-responses.dto';
import { hasFormValue } from '@n-utils/form-data';

@Injectable()
export class FormResponseRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findAllForms(platformId: number, filter: FilterFormDto) {
    const { formType } = filter;

    const result = await this.prismaService.kysely
      .selectFrom('clinicServiceForms as forms')
      .selectAll('forms')
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('clinicServiceFields as fields')
            .selectAll('fields')
            .select((eb1) => [
              jsonArrayFrom(
                eb1.selectFrom('clinicServiceFields as childrenFields')
                  .selectAll('childrenFields')
                  .whereRef('childrenFields.parentId', '=', 'fields.id')
                  .where('childrenFields.isActive', '=', true),
              ).$notNull().as('childrenFields'),
            ])
            .whereRef('fields.formId', '=', 'forms.id')
            .where('fields.parentId', 'is', null)
            .where('fields.isActive', '=', true)
            .orderBy('fields.index asc'),
        ).$notNull().as('fields'),
      ])
      .where('forms.platformId', '=', platformId)
      .$if(!!formType, (qb) => qb.where(() => sql`"forms"."type" = ANY(${formType}::"ClinicFormType"[])`))
      .execute();

    return result;
  }

  async findAllFormResponses(platformId: number, filter: FilterFormResponseDto) {
    const { referenceCode, formType } = filter;

    const fieldResponses = await this.prismaService.clinicServiceFormResponse.findMany({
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

    const result = await this.prismaService.clinicServiceFormResponse.findMany({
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

  async findCurrentFormResponse(platformId: number, filter: FilterFormResponseParams) {
    const {
      referenceCode,
      formType,
      sex,
      customerId,
    } = filter;

    const result = await this.prismaService.kysely
      .selectFrom('clinicServiceFormResponses as formResponses')
      .leftJoin('clinicServiceForms as forms', 'forms.id', 'formResponses.formId')
      .where('formResponses.platformId', '=', platformId)
      .where('formResponses.isActive', '=', true)
      .$if(!!customerId, (qb) => qb.where('formResponses.customerId', '=', Number(customerId)))
      .$if(!!referenceCode, (qb) => qb.where('formResponses.referenceCode', '=', referenceCode))
      .where(sql<string>`CAST(forms.type AS TEXT)`, '=', formType)
      .where('forms.isActive', '=', true)
      .selectAll(['formResponses'])
      .select((eb) => [
        jsonObjectFrom(
          eb.selectFrom('clinicServiceForms as forms1')
            .selectAll('forms1')
            .select((eb1) => [
              jsonArrayFrom(
                eb1.selectFrom('clinicServiceFields as fields1')
                  .selectAll('fields1')
                  .select((eb2) => [
                    jsonArrayFrom(
                      eb2.selectFrom('clinicServiceFields as childrenFields')
                        .selectAll('childrenFields')
                        .whereRef('childrenFields.parentId', '=', 'fields1.id')
                        .where('childrenFields.isActive', '=', true),
                    ).$notNull().as('childrenFields'),
                  ])
                  .whereRef('fields1.formId', '=', 'forms.id')
                  .where('fields1.parentId', 'is', null)
                  .$if(!!sex, (qb) => qb
                    .where((sub) => sub.or([
                      sub('fields1.metadata', '@>', sql.raw(`'{"object": "${sex}"}'::jsonb`)),
                      sub.not((a) => a.eb('fields1.metadata', '?', 'object')),
                    ])))
                  .where('fields1.isActive', '=', true)
                  .orderBy('fields1.index asc'),
              ).$notNull().as('fields'),
            ])
            .whereRef('forms1.id', '=', 'forms.id')
            .where('forms1.isActive', '=', true),
        ).$notNull().as('form'),

        jsonArrayFrom(
          eb.selectFrom('clinicServiceFieldResponses as fieldResponses')
            .selectAll('fieldResponses')
            .whereRef('fieldResponses.responseId', '=', 'formResponses.id')
            // .where('fieldResponses.metadata', 'is', null)
            .where('fieldResponses.isActive', '=', true),
        ).$notNull().as('fieldResponses'),
      ])
      .orderBy('forms.index', 'asc')
      .execute();

    return result;
  }

  async findFormResponseByReferenceCodeAndFormType(platformId: number, referenceCode: string, formType: ClinicFormType) {
    const result = await this.prismaService.clinicServiceFormResponse.findFirst({
      where: {
        platformId,
        referenceCode,
        form: {
          type: formType,
          isActive: true,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return result;
  }

  async createDefaultFormResponses(platformId: number, referenceCode: string, formType: ClinicFormType) {
    const listForms = await this.txHost.tx.clinicServiceForm.findMany({
      where: {
        platformId,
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

    const visit = await this.prismaService.clinicServiceVisit.findFirst({
      where: {
        id: Number(referenceCode),
      },
      select: {
        id: true,
        customerId: true,
      },
    });

    return this.txHost.withTransaction(async () => {
      try {
        const createFormResponsesBody = listForms.map((form) => ({
          formId: form.id,
          platformId,
          referenceCode,
          customerId: visit.customerId,
        }));

        const createFormResponse = await this.txHost.tx.clinicServiceFormResponse.createManyAndReturn({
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
          const listField = await this.txHost.tx.clinicServiceField.findMany({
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

        // eslint-disable-next-line arrow-body-style
        const createFieldResponsesBodyPromise = listFormResponseIdsWithFieldIds.map(async (formResponse) => {
          return Promise.all(formResponse.listField.map(async (field) => ({
            platformId,
            formResponseId: formResponse.formResponseId,
            fieldId: field.id,
          })));
        });

        const createFieldResponsesBody = await Promise.all(createFieldResponsesBodyPromise);

        await this.txHost.tx.clinicServiceFieldResponse.createMany({
          data: createFieldResponsesBody.flat(),
        });

        return createFormResponse;
      } catch (error) {
        if (error.code === 'P2002') {
          const existingFormResponses = await this.txHost.tx.clinicServiceFormResponse.findMany({
            where: {
              platformId,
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

  async findFormResponseById(platformId: number, formResponseId: string) {
    return this.prismaService.clinicServiceFormResponse.findFirst({
      where: {
        platformId,
        id: formResponseId,
      },
      include: {
        form: true,
      },
    });
  }

  async findFieldResponsesByIds(platformId: number, referenceCode: string, fields: string[], includeField = false) {
    const result = await this.prismaService.clinicServiceFieldResponse.findMany({
      where: {
        platformId,
        fieldId: {
          in: fields,
        },
        response: {
          referenceCode,
        },
      },
      include: {
        field: includeField,
      },
    });

    return result;
  }

  async validateFieldMetadata(platformId: number, fieldId: string, metadata: Prisma.JsonValue) {
    const field = await this.prismaService.clinicServiceField.findFirst({
      where: {
        id: fieldId,
        platformId,
        ...allRecordsCondition,
      },
    });

    const { type } = field;

    switch (type) {
      case ClinicFieldType.TEXT:
        metadata = metadata as { value: string };
        if (metadata.value !== null && typeof metadata.value !== 'string' && typeof metadata.value !== 'number') {
          return false;
        }
        break;
      default:
        return true;
    }

    return true;
  }

  async updateFieldResponses(
    platformId: number,
    listData: { id: string; metadata: Prisma.JsonValue }[],
  ) {
    const promises = listData.map((data) => this.prismaService.clinicServiceFieldResponse.update({
      where: {
        platformId,
        id: data.id,
      },
      data: {
        metadata: data.metadata,
      },
    }));

    const result = await Promise.all(promises);
    return result;
  }

  async findFormResponseByCustomerIdAndFormType(platformId: number, customerId: number, formType: ClinicFormType, from: Date) {
    const result = await this.prismaService.clinicServiceFormResponse.findFirst({
      where: {
        platformId,
        customerId: Number(customerId),
        createdAt: {
          gte: from,
        },
        form: {
          type: formType,
          isActive: true,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return result;
  }

  async createDefaultFormResponsesByCustomerId(platformId: number, customerId: number, formType: ClinicFormType) {
    const listForms = await this.txHost.tx.clinicServiceForm.findMany({
      where: {
        platformId,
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
          platformId,
          customerId: Number(customerId),
        }));

        await this.txHost.tx.clinicServiceFormResponse.updateMany({
          where: {
            customerId: Number(customerId),
          },
          data: {
            isActive: false,
          },
        });

        const createFormResponse = await this.txHost.tx.clinicServiceFormResponse.createManyAndReturn({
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
          const listField = await this.txHost.tx.clinicServiceField.findMany({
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

        // eslint-disable-next-line arrow-body-style
        const createFieldResponsesBodyPromise = listFormResponseIdsWithFieldIds.map(async (formResponse) => {
          return Promise.all(formResponse.listField.map(async (field) => ({
            platformId,
            formResponseId: formResponse.formResponseId,
            fieldId: field.id,
          })));
        });

        const createFieldResponsesBody = await Promise.all(createFieldResponsesBodyPromise);

        await this.txHost.tx.clinicServiceFieldResponse.createMany({
          data: createFieldResponsesBody.flat(),
        });

        return createFormResponse;
      } catch (error) {
        if (error.code === 'P2002') {
          const existingFormResponses = await this.txHost.tx.clinicServiceFormResponse.findMany({
            where: {
              platformId,
              customerId: Number(customerId),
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

  async findFieldResponsesByCustomerIdAndIds(platformId: number, customerId: number, fields: string[], includeField = false) {
    const result = await this.prismaService.clinicServiceFieldResponse.findMany({
      where: {
        platformId,
        fieldId: {
          in: fields,
        },
        response: {
          customerId: Number(customerId),
          isActive: true,
        },
      },
      include: {
        field: includeField,
      },
    });

    return result;
  }

  async findFieldResponsesByCustomerId(platformId: number, customerId: number) {
    const result = await this.prismaService.clinicServiceFieldResponse.findMany({
      where: {
        platformId,
        response: {
          customerId: Number(customerId),
          isActive: true,
        },
      },
    });

    return result;
  }

  async checkFormDefaultCustomer(platformId: number, customerId: number) {
    const formResponses = await this.prismaService.kysely
      .selectFrom('clinicServiceFormResponses as formResponses')
      .leftJoin('clinicServiceForms as forms', 'forms.id', 'formResponses.formId')
      .where('formResponses.platformId', '=', platformId)
      .where('formResponses.customerId', '=', Number(customerId))
      .where('formResponses.referenceCode', 'is', null)
      .where('formResponses.isActive', '=', true)
      .where('forms.isActive', '=', true)
      .select(['formResponses.id', 'formResponses.formId', 'formResponses.referenceCode'])
      .select((eb) => [
        jsonObjectFrom(
          eb.selectFrom('clinicServiceForms as forms1')
            .select(['forms1.id', 'forms1.index'])
            // .select((eb1) => [
            //   jsonArrayFrom(
            //     eb1.selectFrom('clinicServiceFields as fields1')
            //       .select(['fields1.id', 'fields1.metadata', 'fields1.index', 'fields1.parentId'])
            //       .whereRef('fields1.formId', '=', 'forms.id')
            //       .where('fields1.isActive', '=', true)
            //       .orderBy('fields1.index asc'),
            //   ).$notNull().as('fields'),
            // ])
            .whereRef('forms1.id', '=', 'forms.id')
            .where('forms1.isActive', '=', true),
        ).$notNull().as('form'),

        jsonArrayFrom(
          eb.selectFrom('clinicServiceFieldResponses as fieldResponses')
            .select((eb1) => [
              jsonObjectFrom(
                eb1.selectFrom('clinicServiceFields as fields')
                  .select(['fields.id', 'fields.metadata', 'fields.index', 'fields.parentId', 'fields.type'])
                  .whereRef('fields.id', '=', 'fieldResponses.fieldId')
                  .where('fields.isActive', '=', true)
                  .orderBy('fields.index asc'),
              ).$notNull().as('field'),
            ])
            .select(['fieldResponses.fieldId', 'fieldResponses.metadata'])
            .whereRef('fieldResponses.responseId', '=', 'formResponses.id')
            .where('fieldResponses.isActive', '=', true),
        ).$notNull().as('fieldResponses'),
      ])
      .execute();

    if (!formResponses.length) {
      return {
        customerFormIds: [],
        isDefaultFormResponse: false,
      };
    }

    const customerFormIds = formResponses.reduce((latest, current) => {
      if (!latest.includes(current.id)) {
        latest.push(current.id);
      }
      return latest;
    }, [] as string[]);


    const isDefaultFormResponse = formResponses.some((formResponse) => hasFormValue(formResponse));

    return {
      customerFormIds: customerFormIds,
      isDefaultFormResponse,
    };
  }

  async checkFormByReferenceCode(platformId: number, referenceCode: string) {
    const formResponses = await this.prismaService.kysely
      .selectFrom('clinicServiceFormResponses as formResponses')
      .leftJoin('clinicServiceForms as forms', 'forms.id', 'formResponses.formId')
      .where('formResponses.platformId', '=', platformId)
      .where('formResponses.referenceCode', '=', referenceCode)
      .where('formResponses.isActive', '=', true)
      .where('forms.isActive', '=', true)
      .select(['formResponses.id'])
      .select((eb) => [
        jsonObjectFrom(
          eb.selectFrom('clinicServiceForms as forms1')
            .select(['forms1.id', 'forms1.index'])
            .select((eb1) => [
              jsonArrayFrom(
                eb1.selectFrom('clinicServiceFields as fields1')
                  .select(['fields1.id', 'fields1.metadata', 'fields1.index', 'fields1.parentId'])
                  .whereRef('fields1.formId', '=', 'forms.id')
                  .where('fields1.isActive', '=', true)
                  .orderBy('fields1.index asc'),
              ).$notNull().as('fields'),
            ])
            .whereRef('forms1.id', '=', 'forms.id')
            .where('forms1.isActive', '=', true),
        ).$notNull().as('form'),

        jsonArrayFrom(
          eb.selectFrom('clinicServiceFieldResponses as fieldResponses')
            .select(['fieldResponses.fieldId', 'fieldResponses.metadata'])
            .whereRef('fieldResponses.responseId', '=', 'formResponses.id')
            .where('fieldResponses.isActive', '=', true),
        ).$notNull().as('fieldResponses'),
      ])
      .execute();

    if (!formResponses.length) {
      return false;
    }

    const lastFormResponse = formResponses.reduce((latest, current) => {
      if (!latest) {
        return current;
      }

      const latestIndex = latest.form?.index ?? 0;
      const currentIndex = current.form?.index ?? 0;

      return currentIndex > latestIndex ? current : latest;
    }, null as (typeof formResponses)[number] | null);

    if (!lastFormResponse) {
      return false;
    }

    const parentFields = (lastFormResponse.form?.fields ?? []).filter((field) => !field.parentId);

    if (!parentFields.length) {
      return true;
    }

    const lastField = parentFields[parentFields.length - 1];
    const lastFieldResponse = lastFormResponse.fieldResponses.find(
      (fieldResponse) => fieldResponse.fieldId === lastField.id,
    );

    return Boolean(lastFieldResponse?.metadata);
  }

  async findFormById(formId: number) {
    return this.prismaService.formServiceForm.findFirst({
      where: {
        id: formId,
      },
    });
  }

  async updateReferenceCode(ids: string[], referenceCode: string) {
    return this.txHost.tx.clinicServiceFormResponse.updateMany({
      where: {
        id: {
          in: ids,
        },
      },
      data: {
        referenceCode,
      },
    });
  }
}
