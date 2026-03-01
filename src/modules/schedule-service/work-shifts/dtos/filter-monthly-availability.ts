import {
  IsArray, IsOptional, Min, IsInt,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';

export class FilterMonthlyAvailabilityDto {
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    branchId: number;

  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    productServiceId: number;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
    staffIds?: number[];

  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    year: number;

  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    month: number;
}
