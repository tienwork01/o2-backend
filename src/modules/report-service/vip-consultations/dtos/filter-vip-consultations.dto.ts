import { SortOrder, ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNumber, IsOptional,
  Min,
} from 'class-validator';

export class FilterVipConsultationDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    customerId: number;

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    creatorIds?: number[];

  @IsOptional()
  @ApiProperty({
    required: false,
  })
    sortBy?: string;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
  })
    sortDirection?: string;
}

export type FilterVipConsultationParams = {
  customerId: number;
  creatorIds?: number[];
  sortBy?: string;
  sortDirection?: string;
};
