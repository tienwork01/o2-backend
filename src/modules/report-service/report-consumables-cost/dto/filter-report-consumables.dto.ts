import { SortOrder } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsEnum, IsInt, IsNotEmpty, IsOptional,
} from 'class-validator';

export enum ReportConsumablesCostSortBy {
  TOTAL_COST = 'totalCost',
}

export class FilterReportConsumablesDto {
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
  consumableTypeIds?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
  warehouseIds?: number[];

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm từ ngày được tạo',
  })
  from: Date;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm đến ngày được tạo',
  })
  to: Date;

  @IsOptional()
  @IsEnum(ReportConsumablesCostSortBy)
  @ApiProperty({
    required: false,
    enum: ReportConsumablesCostSortBy,
  })
  sortBy?: ReportConsumablesCostSortBy;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
    enum: SortOrder,
  })
  sortDirection?: string;
}

export type FilterReportConsumablesParams = {
  consumableTypeIds?: number[];
  warehouseIds?: number[];
  from: Date;
  to: Date;
  sortBy?: ReportConsumablesCostSortBy;
  sortDirection?: string;
};
