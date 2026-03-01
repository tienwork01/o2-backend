import { SortOrder, ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils/common.util';
import { ApiProperty } from '@nestjs/swagger';
import { ImportTransactionStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { TransformToArrayOfNumbers, TransformToAnyArray } from '@n-decorators';

export class FilterImportTransactionDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã của phiếu xác nhận, mã phiếu yêu cầu hoặc mã tham chiếu',
  })
    search?: string;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    typeIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    warehouseIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    stockZoneIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    creatorIds?: number[];

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(ImportTransactionStatus, { each: true })
  @ApiProperty({
    required: false,
    enum: ImportTransactionStatus,
    isArray: true,
  })
    statuses?: ImportTransactionStatus[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày DD/MM/YYYY',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày DD/MM/YYYY',
  })
    to?: Date;

  @IsOptional()
  @IsIn(['createdAt', 'code', 'requestCode', 'requestReferenceCode', 'importType', 'warehouse', 'exportWarehouse', 'stockZone', 'status', 'creator'])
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
    // example: ['1', '2'],
  })
    skus?: string[];
}

export type FilterImportTransactionParams = {
  search?: string;
  typeIds?: number[];
  warehouseIds?: number[];
  stockZoneIds?: number[];
  creatorIds?: number[];
  statuses?: ImportTransactionStatus[];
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
