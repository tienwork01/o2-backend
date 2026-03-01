import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional, IsString, Max, Min,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { parseToISODate } from '@n-utils';

export class FilterCustomerLateArrivalDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    branchIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    staffIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    resultIds?: number[];

  @IsOptional()
  @TransformToBoolean()
  @ApiProperty({
    required: false,
    description: 'Theo phân nhóm khách hàng (có khám hoặc không khám)',
  })
    hasDoctor?: boolean;

  @IsOptional()
  @TransformToAnyArray()
  @IsString({ each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: String,
  })
    stages?: string[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày: yyyy-mm-dd',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: yyyy-mm-dd',
  })
    to?: Date;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(ValidateConst.DAYS_OVERDUE.min)
  @Max(ValidateConst.DAYS_OVERDUE.max)
  @ApiProperty({
    required: false,
    description: 'Số ngày trễ hẹn',
  })
    minDaysOverdue?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(ValidateConst.DAYS_OVERDUE.min)
  @Max(ValidateConst.DAYS_OVERDUE.max)
  @ApiProperty({
    required: false,
    description: 'Số ngày trễ hẹn',
  })
    maxDaysOverdue?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo ID, SDT hoặc tên khách hàng',
  })
    search?: string;

  constructor() {
    this.maxDaysOverdue = ValidateConst.DAYS_OVERDUE.max;
    this.minDaysOverdue = ValidateConst.DAYS_OVERDUE.min;
  }
}

export type FilterCustomerLateArrivalParams = {
  branchIds?: number[];
  staffIds?: number[];
  resultIds?: number[];
  hasDoctor?: boolean;
  stages?: string[];
  from?: Date;
  to?: Date;
  minDaysOverdue?: number;
  maxDaysOverdue?: number;
  search?: string;
};
