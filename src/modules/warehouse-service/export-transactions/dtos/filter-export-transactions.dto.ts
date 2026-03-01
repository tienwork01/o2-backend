import { SortOrder, ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils/common.util';
import { ApiProperty } from '@nestjs/swagger';
import { ExportTransactionStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class FilterExportTransactionsDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã của phiếu xác nhận, mã phiếu yêu cầu hoặc mã tham chiếu',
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
    stockZoneIds?: number[];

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
  @IsEnum(ExportTransactionStatus, { each: true })
  @ApiProperty({
    required: false,
    enum: ExportTransactionStatus,
    isArray: true,
    // example: ['NEW', 'CANCEL'],
  })
    statuses?: ExportTransactionStatus[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    // example: '24-01-2024',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    // example: '31-01-2024',
  })
    to?: Date;

  @IsOptional()
  @IsIn(['createdAt', 'code', 'requestCode', 'requestReferenceCode', 'exportType', 'warehouse', 'importWarehouse', 'stockZone', 'status', 'creator'])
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

export type FilterExportTransactionsParams = {
  search?: string;
  typeIds?: number[];
  warehouseIds?: number[];
  stockZoneIds?: number[];
  creatorIds?: number[];
  statuses?: ExportTransactionStatus[];
  from?: Date;
  to?: Date;
  sortBy?: string;
  sortDirection?: string;
  page?: number;
  pageSize?: number;
  limit?: number;
  offset?: number;
  skus?: string[];
};
