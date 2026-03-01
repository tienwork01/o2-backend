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
} from 'class-validator';
import { parseToISODate } from '@n-utils/common.util';
import { WarehouseTransferStatus } from '@prisma/client';
import { SortOrder, ValidateConst } from '@n-constants';
import { OrderByDirectionExpression } from 'kysely';
import { TransformToAnyArray, TransformToArrayOfNumbers } from '@n-decorators';

type SortBy = 'code' | 'exportWarehouse' | 'importWarehouse' | 'status' | 'creator' | 'createdAt';

export class FilterWarehouseTransferDto extends PaginationParamsDto {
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
    isArray: true,
    // example: ['1', '2'],
  })
    exportWarehouseIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    importWarehouseIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    creatorIds?: number[];

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(WarehouseTransferStatus, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    enum: WarehouseTransferStatus,
  })
    statuses?: WarehouseTransferStatus[];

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
  @IsIn(['code', 'exportWarehouse', 'importWarehouse', 'status', 'creator', 'createdAt'])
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

export type FilterWarehouseTransferParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  exportWarehouseIds?: number[];
  importWarehouseIds?: number[];
  creatorIds?: number[];
  statuses?: WarehouseTransferStatus[];
  from?: Date;
  to?: Date;
  sortBy?: SortBy;
  sortDirection?: OrderByDirectionExpression;
  skus?: string[];
};
