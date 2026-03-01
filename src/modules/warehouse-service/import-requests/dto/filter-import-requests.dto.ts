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
import { ImportRequestStatus } from '@prisma/client';
import { SortOrder, ValidateConst } from '@n-constants';
import { OrderByDirectionExpression } from 'kysely';
import { TransformToBoolean } from '@n-decorators';

type SortBy = 'code' | 'referenceCode' | 'importType' | 'warehouse' | 'exportWarehouse' | 'status' | 'createdAt' | 'creator';

export class FilterImportRequestDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã của yêu cầu',
  })
    search?: string;

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    typeIds?: number[];

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    warehouseIds?: number[];

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    creatorIds?: number[];

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => item)
      : [value]))
  @IsEnum(ImportRequestStatus, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    enum: ImportRequestStatus,
    // example: ['NEW', 'CANCEL'],
  })
    statuses?: ImportRequestStatus[];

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
  @IsIn(['code', 'referenceCode', 'importType', 'warehouse', 'exportWarehouse', 'status', 'createdAt', 'creator'])
  @ApiProperty({
    required: false,
  })
    sortBy?: SortBy;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
    enum: SortOrder,
  })
    sortDirection?: OrderByDirectionExpression;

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
    // example: ['1', '2'],
  })
    skus?: string[];
}

export type FilterImportRequestParams = {
  search?: string;
  typeIds?: number[];
  warehouseIds?: number[];
  exportWarehouseIds?: number[];
  creatorIds?: number[];
  statuses?: ImportRequestStatus[];
  from?: Date;
  to?: Date;
  sortBy?: SortBy;
  sortDirection?: OrderByDirectionExpression;
  page?: number;
  pageSize?: number;
  isActive?: boolean;
  skus?: string[];
};
