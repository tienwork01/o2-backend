import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray, IsEnum, IsIn, IsInt, IsOptional, IsString, Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { parseToISODate } from '@n-utils';
import { SortOrder, ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';

export class FilterPriceDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm sản phẩm theo mã SKU hoặc tên',
  })
    search?: string;

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    supplierIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày có hiệu lực',
  })
    start?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày hết hạn',
  })
    end?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày được tạo',
  })
    createdFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày được tạo',
  })
    createdTo?: Date;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
    creatorIds?: number[];

  @IsOptional()
  @IsIn(['active', 'inactive'])
  @ApiProperty({
    required: false,
    enum: ['active', 'inactive'],
  })
    status?: string;

  @IsOptional()
  @IsIn(['supplier', 'product', 'price', 'vat', 'createdAt', 'priceAfterVat'])
  @ApiProperty({
    required: false,
    enum: ['supplier', 'product', 'price', 'vat', 'createdAt', 'priceAfterVat'],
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
  @IsArray()
  @IsString({ each: true })
  @ApiProperty({
    required: false,
  })
    skus?: string[];

  constructor() {
    super();
    this.sortBy = 'createdAt';
    this.sortDirection = SortOrder.DESC;
  }
}
