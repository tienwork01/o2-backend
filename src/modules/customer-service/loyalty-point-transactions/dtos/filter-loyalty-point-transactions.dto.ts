import { ValidateConst } from '@n-constants';
import { CustomerLoyaltyPointTransactionType } from '@n-database/kysely/enums';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class FilterLoyaltyPointTransactionDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm mã SKU hoặc tên sản phẩm',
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
    type: Number,
  })
    tierIds?: number[];

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => item)
      : [value]))
  @IsEnum(CustomerLoyaltyPointTransactionType, { each: true })
  @ApiProperty({
    required: false,
    enum: CustomerLoyaltyPointTransactionType,
  })
    types?: CustomerLoyaltyPointTransactionType[];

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
}

export class FilterLoyaltyPointTransactionParams {
  search?: string;

  tierIds?: number[];

  types?: CustomerLoyaltyPointTransactionType[];

  from?: Date;

  to?: Date;

  page?: number;

  pageSize?: number;
}

export class ExportLoyaltyPointTransactionParams {
  search?: string;

  tierIds?: number[];

  types?: CustomerLoyaltyPointTransactionType[];

  from?: Date;

  to?: Date;

  offset?: number;

  limit?: number;
}
