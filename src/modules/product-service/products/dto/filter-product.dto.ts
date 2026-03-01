import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsInt,
  IsOptional, IsString, Min,
} from 'class-validator';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ProductGroup } from '@prisma/client';

export class FilterProductDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm sản phẩm theo mã SKU hoặc tên',
  })
    search?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    productCategoryId?: number;

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    productTypeIds?: number[];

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
    example: '24-01-2024',
  })
    to?: Date;

  @IsOptional()
  @Transform(({ value }) => {
    if (!Array.isArray(value)) {
      return [value === 'true'];
    }
    return value.map((item) => {
      if (item === 'true') {
        return true;
      }
      if (item === 'false') {
        return false;
      }
      return item;
    });
  })
  @IsArray()
    isActive?: boolean[];

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm sản phẩm theo tên loại sản phẩm',
  })
    productTypeName?: string;
}

export class SearchFilterDto extends PickType(FilterProductDto, ['search'] as const) {
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    branchId?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    warehouseId?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    stockZoneId?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    customerGroupId?: number;

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    prescriptionItemIds?: number[];
}

export type FilterWithProductCategoryIds = FilterProductParams & {
  productCategoryIds: number[];
};

export type InventorFilterParams = {
  search?: string;
  page?: number;
  pageSize?: number;
  warehouseId?: number;
  stockZoneId?: number;
  customerGroupId?: number;
  branchId?: number;
  prescriptionItemIds?: number[];
};

export type FilterProductParams = {
  search?: string;
  productCategoryId?: number;
  productTypeIds?: number[];
  from?: Date;
  to?: Date;
  isActive?: boolean[];
  productTypeName?: string;
  productGroups?: ProductGroup[];
  shouldBeSentToMisa?: boolean;
};
