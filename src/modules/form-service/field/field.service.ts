import { Injectable } from '@nestjs/common';
import { FIELDS, FORMS } from '@n-constants';
import { isEqual } from 'lodash'; // hoặc tự viết hàm nếu không muốn dùng lodash
import { FieldRepository } from './field.repository';

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((val, idx) => val === sortedB[idx]);
}

@Injectable()
export class FieldService {
  constructor(
    private readonly fieldRepository: FieldRepository,
  ) { }

  async findByLabel(platformId: number, label: string) {
    return this.fieldRepository.findByLabel(platformId, label);
  }

  async updateDiseases(platformId: number, options: string[]) {
    const data = {
      options,
      required: true,
    };

    const field = await this.fieldRepository.findByLabelAndForm(platformId, FORMS.DOCTOR_FORM, FIELDS.DIAGNOSIS);
    const metabase = field.metadata as ({ options: string[], required: boolean });
    const isSameOptions = metabase.options && areStringArraysEqual(metabase.options, options);

    if (isSameOptions) return;

    await this.fieldRepository.inactiveByLabel(platformId, field.id);

    await this.fieldRepository.create({
      platformId,
      index: field.index,
      type: field.type,
      formId: field.formId,
      label: FIELDS.DIAGNOSIS,
      metadata: data,
    });
  }

  async findByIds(ids: number[]) {
    if (!ids?.length) return [];

    return this.fieldRepository.findByIds(ids);
  }
}
