import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

import { SortOrder, ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils/common.util';

export class FilterCustomerDto extends PaginationParamsDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    groupIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    tierIds?: number[];

  @IsOptional()
  @IsString()
  @Transform(({ value }) => {
    if (!value) return value;
    const decoded = decodeURIComponent(value.replace(/\+/g, ' '));
    return decoded.replace(/^\s+/, '');
  })
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo số điện thoại hoặc tên',
    // example: '0399344239',
  })
    search?: string;

  @IsOptional()
  @IsArray()
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    staffIds?: number[];

  @IsOptional()
  @IsArray()
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    creatorIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '24-01-2024', // Update with the desired date format
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '31-01-2024', // Update with the desired date format
  })
    to?: Date;

  @IsOptional()
  @TransformToBoolean()
    isClinic?: boolean;

  @IsOptional()
  @IsIn(['createdAt'])
  @ApiProperty({
    required: false,
  })
    sortBy?: string;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
    enum: SortOrder,
  })
    sortDirection?: string;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    contactChannelIds?: number[];

  constructor() {
    super();
    this.isClinic = false;
  }
}

export type FilterCustomerParams = {
  page?: number;
  pageSize?: number;
  groupIds?: number[];
  tierIds?: number[];
  search?: string;
  staffIds?: number[];
  creatorIds?: number[];
  from?: Date;
  to?: Date;
  isClinic?: boolean;
  sortBy?: string;
  sortDirection?: string;
  contactChannelIds?: number[];
};
