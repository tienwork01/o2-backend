import { SortOrder, ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils/common.util';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { OrderByDirectionExpression } from 'kysely';

type SortBy = 'code' | 'warehouse' | 'importedZone' | 'exportedZone' | 'status' | 'creatorName' | 'createdAt';

export class FilterZoneTransferDto extends PaginationParamsDto {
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
    exportedZoneIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
  })
    importedZoneIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
  })
    creatorIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
  })
    to?: Date;

  @IsOptional()
  @IsIn(['code', 'warehouse', 'importedZone', 'exportedZone', 'status', 'creatorName', 'createdAt'])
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
    // example: ['1', '2'],
  })
    skus?: string[];
}

export type FilterZoneTransferParams = {
  search?: string;
  warehouseIds?: number[];
  exportedZoneIds?: number[];
  importedZoneIds?: number[];
  creatorIds?: number[];
  from?: Date;
  to?: Date;
  page?: number;
  pageSize?: number;
  sortBy?: SortBy;
  sortDirection?: OrderByDirectionExpression;
  skus?: string[];
};
