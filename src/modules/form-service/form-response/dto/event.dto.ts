import { FormType } from '@prisma/client';

export type FormResponseEventPayload = {
  referenceCode: string;
  formType: FormType;
  fields: {
    fieldId: number;
    metadata: {
      [key: string]: any;
    };
  }[];
};
