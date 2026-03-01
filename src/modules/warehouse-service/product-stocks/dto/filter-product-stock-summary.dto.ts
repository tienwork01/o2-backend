import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, IsOptional, IsString, Min, IsEnum,
  IsBoolean,
} from 'class-validator';
import { PaginationParamsDto } from '@n-dtos';
import { SortOrder, ValidateConst } from '@n-constants';
import { Transform } from 'class-transformer';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { parseToISODate } from '@n-utils';

export class FilterProductStockSummaryDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm mã vạch, mã SKU hoặc tên sản phẩm',
  })
    search?: string;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
  })
    warehouseIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
  })
    productIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
  })
    stockZoneIds?: number[];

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
  @IsString()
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
  @ApiProperty({
    required: false,
  })
    isPhysicalQuantity?: boolean;
}

export type FilterProductStockSummaryParams = {
  search?: string;
  page?: number;
  pageSize?: number;
  warehouseIds?: number[];
  stockZoneIds?: number[];
  productIds?: number[];
  from?: Date;
  to?: Date;
  sortBy?: string;
  sortDirection?: string;
  isPhysicalQuantity?: boolean;
};
