import { PartialType } from '@nestjs/swagger';
import { CreateImportRequestDto } from './create-import-request.dto';

export class UpdateImportRequestDto extends PartialType(CreateImportRequestDto) {

}

export type UpdateImportRequestParams = {
  platformId: number;
  importRequestId: number;
  code?: string;
  creatorId?: number;
  creatorName?: string;
};
