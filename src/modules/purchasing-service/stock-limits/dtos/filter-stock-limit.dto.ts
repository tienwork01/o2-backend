import {
  IsString, IsInt, IsOptional, Min,
  IsEnum,
} from 'class-validator';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { SortOrder, ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { Transform } from 'class-transformer';
import { parseToISODate } from '@n-utils';

export enum StockLimitSortBy {
  SOLD_QUANTITY = 'soldQuantity',
  QUANTITY_TO_IMPORT = 'quantityToImport',
  QUANTITY_TO_EXPORT = 'quantityToExport',
  PHYSICAL_QUANTITY = 'physicalQuantity',
  SELLABLE_DAYS = 'sellableDays',
  MIN_QUANTITY = 'minQuantity',
  MAX_QUANTITY = 'maxQuantity',
}

export class FilterStockLimitDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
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
    warehouseIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm ngày',
    example: '24-01-2024',
  })
    date?: Date;

  @IsOptional()
  @IsEnum(['INSTOCK', 'OUTSTOCK'])
  @ApiProperty({
    required: false,
    enum: ['INSTOCK', 'OUTSTOCK'],
  })
    status?: 'INSTOCK' | 'OUTSTOCK';

  @IsOptional()
  @IsEnum(StockLimitSortBy)
  @ApiProperty({
    required: false,
    description: 'soldQuantity | quantityToImport | quantityToExport | physicalQuantity | sellableDays | minQuantity | maxQuantity',
  })
    sortBy?: StockLimitSortBy = StockLimitSortBy.SELLABLE_DAYS;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
  })
    sortDirection?: SortOrder = SortOrder.DESC;
}

export type FilterStockLimitParams = {
  search?: string;
  warehouseIds?: number[];
  date?: Date;
  page?: number;
  pageSize?: number;
  status?: 'INSTOCK' | 'OUTSTOCK';
  sortBy?: StockLimitSortBy;
  sortDirection?: SortOrder;
};
