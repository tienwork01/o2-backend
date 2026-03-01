import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional, IsString, Min,
} from 'class-validator';

import { SortOrder, ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { OrderStatus, OrderType } from '@prisma/client';

export class FilterOrderDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
    description: 'Chỉ có thể là SO hoặc SOR',
    enum: OrderType,
  })
    orderType?: OrderType;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @Min(ValidateConst.OBJECT_ID.min)
  @IsInt()
    customerId?: number;

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    branchIds?: number[];

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    warehouseIds?: number[];

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã SKU hoặc tên',
  })
    search?: string;

  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value
      : [value]))
  @IsArray()
  @IsEnum(OrderStatus, { each: true })
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo trạng thái: NEW | PAID | CANCEL',
    isArray: true,
    enum: OrderStatus,
    enumName: 'OrderStatus',
  })
    status?: OrderStatus[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày: dd-mm-yyyy',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: dd-mm-yyyy',
  })
    to?: Date;

  @IsOptional()
  @IsIn(['code', 'referenceCode', 'warehouse', 'branch', 'status', 'createdAt'])
  @ApiProperty({
    required: false,
    description: 'code | referenceCode | warehouse | branch | status | createdAt',
  })
    sortBy?: string;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
  })
    sortDirection?: string;
}
