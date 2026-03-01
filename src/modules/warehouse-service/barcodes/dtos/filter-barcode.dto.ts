import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional, IsIn, IsEnum, IsString, IsInt,
  Min,
} from 'class-validator';
import { PaginationParamsDto } from '@n-dtos';
import { SortOrder, ValidateConst } from '@n-constants';
import { Transform } from 'class-transformer';

export class FilterBarcodeDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã vạch, mã SKU hoặc tên sản phẩm',
  })
    search?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
    type: Number,
  })
    productId?: number;

  @IsOptional()
  @IsIn(['product', 'barcode', 'lotNumber', 'mfgDate', 'expDate', 'createdAt'])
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
}

export type FilterBarcodeParams = {
  search?: string;
  productId?: number;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: string;
};
