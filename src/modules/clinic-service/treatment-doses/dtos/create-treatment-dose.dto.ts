import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils/common.util';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean, IsInt, IsNotEmpty, IsOptional, Min,
} from 'class-validator';
import { TransformToBoolean } from '@n-decorators';

export class CreateTreatmentDoseDto {
  @ApiProperty({ example: 123 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    customerId: number;

  @ApiProperty({
    required: true,
    description: 'ID của hoạt chất',
    example: 1,
  })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    productActiveIngredientId: number;

  @ApiProperty({
    required: true,
    description: 'Cân nặng (kg)',
    example: 50,
  })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    weight: number;

  @ApiProperty({
    required: true,
    description: 'Liều tích lũy (mg/kg)',
    example: 120,
  })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    dosePerWeight: number;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: true,
    description: 'Ngày bắt đầu',
    example: '24-01-2024',
  })
    startDate: Date;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: 1 })
    isForced?: boolean = false;
}

export type CreateTreatmentDoseParams = {
  customerId: number;
  productActiveIngredientId: number;
  weight: number;
  dosePerWeight: number;
  startDate: Date;
  isForced?: boolean;
};
