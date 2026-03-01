import { TransformToAnyArray } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { TreatmentDoseStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum, IsNumber, IsOptional,
} from 'class-validator';

export class FilterTreatmentDoseDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    customerId: number;

  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    visitId: number;

  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    productActiveIngredientId: number;

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(TreatmentDoseStatus, { each: true })
  @ApiProperty({
    required: false,
    enum: TreatmentDoseStatus,
    isArray: true,
    description: 'Lọc theo trạng thái',
  })
    statuses?: TreatmentDoseStatus[];
}

export type FilterTreatmentDoseParams = {
  customerIds?: number[];
  visitIds?: number[];
  productActiveIngredientId?: number;
  statuses?: TreatmentDoseStatus[];
  treatmentDoseIds?: number[];
};
