import { SortOrder } from '@n-constants';
import { TransformToAnyArray, TransformToArrayOfNumbers } from '@n-decorators';
import { SearchPaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsEnum, IsInt, IsOptional, IsString,
} from 'class-validator';

export enum VisitServiceType {
  DOCTOR = 'DOCTOR',
  NURSE = 'NURSE',
  DOCTOR_NURSE = 'DOCTOR_NURSE',
  NONE = 'NONE',
}

export enum VisitSortBy {
  ARRIVAL_DATE = 'arrivalDate',
  CUSTOMER_NAME = 'customerName',
  BRANCH_NAME = 'branchName',
  VISIT_COUNT = 'visitCount',
}

export const EMPTY_OPTION_STRING = 'NONE';
export const EMPTY_OPTION_NUMBER = -1;

export class FilterListVisitsDto extends SearchPaginationParamsDto {
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @ApiProperty({
    required: false,
  })
    branchIds?: number[];

  @IsOptional()
  @IsArray()
  @IsEnum(VisitServiceType, { each: true })
  @TransformToAnyArray()
  @ApiProperty({
    required: false,
    enum: VisitServiceType,
    isArray: true,
  })
    serviceTypes?: VisitServiceType[];

  @IsOptional()
  @IsArray()
  @TransformToAnyArray()
  @ApiProperty({
    required: false,
    type: [String],
  })
    clinicalProgresses?: string[];

  @IsOptional()
  @IsArray()
  @TransformToAnyArray()
  @ApiProperty({
    required: false,
    type: [String],
  })
    clinicalStages?: string[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày đến',
  })
    arrivalDateFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày đến',
  })
    arrivalDateTo?: Date;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày được tạo',
    example: '08:00',
  })
    minArrivalTime?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày được tạo',
    example: '14:00',
  })
    maxArrivalTime?: string;

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @ApiProperty({
    required: false,
  })
    doctorIds?: number[];

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @ApiProperty({
    required: false,
  })
    nurseIds?: number[];

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @ApiProperty({
    required: false,
  })
    cashierStaffIds?: number[];

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @ApiProperty({
    required: false,
  })
    staffAssignmentIds?: number[];

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @ApiProperty({
    required: false,
  })
    servedPharmacistStaffIds?: number[];

  @IsOptional()
  @IsEnum(VisitSortBy)
  @ApiProperty({
    required: false,
    enum: VisitSortBy,
  })
    sortBy?: VisitSortBy;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
    enum: SortOrder,
  })
    sortDirection?: string;
}

export type FilterListVisitsParams = {
  branchIds?: number[];
  serviceTypes?: VisitServiceType[];
  clinicalProgresses?: string[];
  clinicalStages?: string[];
  arrivalDateFrom?: Date;
  arrivalDateTo?: Date;
  minArrivalTime?: string;
  maxArrivalTime?: string;
  doctorIds?: number[];
  nurseIds?: number[];
  cashierStaffIds?: number[];
  staffAssignmentIds?: number[];
  servedPharmacistStaffIds?: number[];
  sortBy?: VisitSortBy;
  sortDirection?: string;
  search?: string;
  page?: number;
  pageSize?: number
};
