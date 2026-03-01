import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, IsNumber, IsOptional, IsString, Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { Transform } from 'class-transformer';
import { parseToISODate } from '@n-utils';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class FilterBarcodeStockDto {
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
    type: Number,
    // example: ['1', '2'],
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
    // example: ['1', '2'],
  })
    productIds?: number[];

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
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(1)
  @ApiProperty({ required: false, example: 1 })
    page?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(1)
  @ApiProperty({ required: false, example: 10 })
    pageSize?: number;
}

export type FilterBarcodeStockParams = {
  search?: string;
  page?: number;
  pageSize?: number;
  warehouseIds?: number[];
  stockZoneIds?: number[];
  productIds?: number[];
  from?: Date;
  to?: Date;
};
