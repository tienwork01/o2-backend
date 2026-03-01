import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsOptional, IsString, Min,
} from 'class-validator';

import { SortOrder, ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate, transformBoolean } from '@n-utils';

export class FilterCommissionDto extends PaginationParamsDto {
  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @IsArray()
  @IsInt({ each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    typeIds?: number[];

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    titleIds?: number[];

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã SKU hoặc tên',
  })
    search?: string;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '24-01-2024', // Update with the desired date format
  })
    start?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '31-01-2024', // Update with the desired date format
  })
    end?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '24-01-2024', // Update with the desired date format
  })
    createdFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '31-01-2024', // Update with the desired date format
  })
    createdTo?: Date;

  @IsOptional()
  @Transform(({ value }) => transformBoolean(value))
  @IsBoolean()
  @ApiProperty({ required: false, example: true, type: Boolean })
    isActive?: boolean;

  @IsOptional()
  @IsIn(['name', 'commissionType', 'title'])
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
}

export type FilterCommissionParams = {
  typeIds?: number[];
  search?: string;
  titleIds?: number[];
  start?: Date;
  end?: Date;
  createdFrom?: Date;
  createdTo?: Date;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: string;
};
