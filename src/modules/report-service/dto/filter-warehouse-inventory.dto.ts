import {
  IsInt, IsOptional, Min,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants';
import { Transform } from 'class-transformer';
import { parseToISODate } from '@n-utils';

export class FilterWarehouseInventoryDto {
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    warehouseId?: number;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: yyyy-mm-dd',
    example: '2024-08-01',
  })
    date?: Date;
}
