import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray, IsInt, IsNotEmpty, IsNumber, IsOptional, Min, ValidateNested,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class SpecialConsumableDetailDto {
  @IsNotEmpty()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(ValidateConst.QUANTITY.min)
  @ApiProperty({ required: true, example: 1 })
    quantity: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    consumableTypeId: number;
}

export class CreateSpecialConsumableDto {
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm từ ngày',
    example: '24-01-2024',
  })
    startDate: Date;

  @IsOptional()
  @Transform(({ value }) => (value ? parseToISODate(value, 'to') : null))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '24-01-2024',
  })
    endDate?: Date;

  @IsNotEmpty()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    productIds?: number[];

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecialConsumableDetailDto)
  @ApiProperty({
    type: [SpecialConsumableDetailDto],
    required: false,
  })
    items: SpecialConsumableDetailDto[];
}
