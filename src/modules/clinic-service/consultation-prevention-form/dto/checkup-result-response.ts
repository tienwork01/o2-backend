export interface FieldMetadata {
  value?: any;
  isChecked?: boolean;
  groupItems?: any[];
  isImportant?: boolean;
  groupSections?: any[];
  [key: string]: any;
}

export interface FieldRef {
  label: string;
}

export interface FieldResponse {
  id: number;
  platformId: number;
  formResponseId: number;
  fieldId: number;
  metadata: FieldMetadata | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  field: FieldRef;
}

export interface FieldDefinition {
  id: number;
  platformId: number;
  formId: number;
  index: number;
  newIndex: number | null;
  label: string;
  type: string;
  metadata: any;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FormDefinition {
  id: number;
  platformId: number;
  titleIds: number[];
  index: number;
  newIndex: number | null;
  name: string;
  description: string | null;
  type: string; // 'CHECKUP_RESULT_V2', ...
  metadata: any;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  fields: FieldDefinition[];
}

export interface FormResponse {
  id: number;
  platformId: number;
  formId: number;
  referenceCode: string;
  userType: string;
  createdById: number;
  createdByName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  fieldResponses: FieldResponse[];
  form: FormDefinition;
}

export type InformationCollectionFormResult = FormResponse[];
