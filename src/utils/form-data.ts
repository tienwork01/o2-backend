
interface FieldMetadata {
  value?: any;
  isChecked?: boolean;
  groupItems?: any[][];
  isImportant?: boolean;
  groupSections?: any[][];
  isHiddenImportant?: boolean;
}

interface Field {
  type: 'SELECT' | 'MULTI_SELECT' | 'TEXT' | 'NUMBER' | 'CHECKBOX' | 'GROUP_ITEMS' | 'GROUP_SECTION' | 'CHOICE_MULTI' | 'CHOICE_SINGLE'
  | 'CHOICE_RANKING' | 'RATING' | 'TAB' | 'SELECT_MULTI' | 'SELECT_SINGLE' | 'CHOICE_SINGLE_TITLE';
}

interface FieldResponse {
  metadata: FieldMetadata | null;
  field: Field;
}

interface FormResponse {
  id: number | string;
  formId: number | string;
  referenceCode: string;
  fieldResponses: FieldResponse[];
}

/**
 * Kiểm tra xem một giá trị có được coi là "có giá trị" hay không
 */
function hasValue(value: any): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'number') return true;
  if (typeof value === 'boolean') return true;
  return false;
}


/**
 * Kiểm tra GROUP_ITEMS có giá trị hay không
 * Là mảng của mảng, không tính cột đầu tiên của mỗi row
 */
function hasGroupItemsValue(groupItems: any[][]): boolean {
  if (!Array.isArray(groupItems) || groupItems.length === 0) return false;

  return groupItems.some(row => {
    if (!Array.isArray(row) || row.length <= 1) return false;

    // Bỏ qua cột đầu tiên (index 0), check từ cột thứ 2 trở đi
    return row.slice(1).some(cell => {
      const value = cell?.metadata?.value;
      return hasValue(value);
    });
  });
}

/**
 * Kiểm tra GROUP_SECTION có giá trị hay không
 * Là mảng của mảng, không check mảng đầu tiên
 */
function hasGroupSectionValue(groupSections: any[][]): boolean {
  if (!Array.isArray(groupSections) || groupSections.length === 0) return false;

  return groupSections.some(row => {
    if (!Array.isArray(row) || row.length <= 1) return false;

    // Bỏ qua 2 cột đầu tiên (index 0, 1), check từ cột thứ 3 trở đi
    return row.slice(2).some(cell => {
      const value = cell?.metadata?.value;
      return hasValue(value);
    });
  });
}

/**
 * Kiểm tra một fieldResponse có giá trị hay không dựa vào type
 */
function hasFieldValue(fieldResponse: FieldResponse): boolean {
  const { metadata, field } = fieldResponse;

  if (!metadata) return false;

  switch (field.type) {
    case 'GROUP_ITEMS':
      return hasGroupItemsValue(metadata.groupItems || []);

    case 'GROUP_SECTION':
      return hasGroupSectionValue(metadata.groupSections || []);

    case 'SELECT':
    case 'MULTI_SELECT':
    case 'SELECT_MULTI':
    case 'SELECT_SINGLE':
    case 'CHOICE_MULTI':
    case 'CHOICE_SINGLE':
    case 'TEXT':
    case 'NUMBER':
      return hasValue(metadata.value);

    case 'CHECKBOX':
      // Check isChecked hoặc isHiddenImportant
      return metadata.isChecked === true || metadata.isHiddenImportant === true;

    case 'CHOICE_RANKING':
    case 'RATING':
    case 'TAB':
    default:
      return false;
  }
}

/**
 * Kiểm tra một form response có giá trị hay không
 */
function hasFormValue(formResponse: FormResponse): boolean {
  return formResponse.fieldResponses.some(fieldResponse =>
    hasFieldValue(fieldResponse)
  );
}

/**
 * Tìm form response mới nhất có giá trị
 */
function findLatestFormResponseWithValue(formResponses: FormResponse[]): FormResponse | undefined {
  return formResponses
    .sort((a, b) => Number(b.referenceCode) - Number(a.referenceCode))
    .find(formResponse => hasFormValue(formResponse));
}


export {
  hasValue,
  hasGroupItemsValue,
  hasGroupSectionValue,
  hasFieldValue,
  hasFormValue,
  findLatestFormResponseWithValue,
  type FormResponse,
  type FieldResponse,
  type FieldMetadata,
  type Field
};
