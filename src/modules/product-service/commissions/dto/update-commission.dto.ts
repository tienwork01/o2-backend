import { PartialType } from '@nestjs/swagger';
import { CreateCommissionDto } from './create-commission.dto';

export class UpdateCommissionDto extends PartialType(CreateCommissionDto) {}

export type UpdateCommissionParams = {
  typeId?: number;
  productId?: number;
  titleId?: number;
  commissionRate?: number;
  commissionCash?: number;
  start?: Date;
  end?: Date;
  mode?: 'override' | 'strict';
};
