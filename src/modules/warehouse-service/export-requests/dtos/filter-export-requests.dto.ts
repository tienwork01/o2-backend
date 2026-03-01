import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  Min,
  IsIn,
  IsString,
  IsBoolean,
} from 'class-validator';
import { parseToISODate } from '@n-utils/common.util';
import { ExportRequestStatus } from '@prisma/client';
import { SortOrder, ValidateConst } from '@n-constants';
import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';

export class FilterExportRequestDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã của yêu cầu',
  })
    search?: string;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    typeIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    warehouseIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    creatorIds?: number[];

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(ExportRequestStatus, { each: true })
  @ApiProperty({
    required: false,
    enum: ExportRequestStatus,
    // example: ['NEW', 'CANCEL'],
  })
    statuses?: ExportRequestStatus[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '24-01-2024',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '31-01-2024',
  })
    to?: Date;

  @IsOptional()
  @IsIn(['code', 'referenceCode', 'exportType', 'warehouse', 'status', 'createdAt', 'creator'])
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
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({ required: false })
    isActive?: boolean;

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => item.toString())
      : [value.toString()]))
  @IsString({ each: true })
  @ApiProperty({
    required: false,
    isArray: true,
  })
    skus?: string[];
}

export type FilterExportRequestParams = {
  search?: string;
  typeIds?: number[];
  warehouseIds?: number[];
  creatorIds?: number[];
  statuses?: ExportRequestStatus[];
  from?: Date;
  to?: Date;
  sortBy?: string;
  sortDirection?: string;
  page?: number;
  pageSize?: number;
  isActive?: boolean;
  skus?: string[];
};
