import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  Min,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { Transform } from 'class-transformer';

export class FilterReportKioskStocksDto {
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    warehouseId?: number;
}

export type FilterReportKioskStocksParams = {
  warehouseId?: number;
};
