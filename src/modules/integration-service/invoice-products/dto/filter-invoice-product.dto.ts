import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsBoolean, IsEnum, IsInt,
  IsOptional, IsString, Min,
} from 'class-validator';
import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { ProductGroup } from '@prisma/client';

export class FilterInvoiceProductDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm sản phẩm theo mã SKU hoặc tên',
  })
    search?: string;

  @IsOptional()
  @TransformToAnyArray()
  @IsArray()
  @IsEnum(ProductGroup, { each: true })
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm sản phẩm theo nhóm sản phẩm',
    enum: ProductGroup,
    isArray: true,
  })
    productGroups?: ProductGroup[];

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
    example: '2024-01-01',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '2024-01-01',
  })
    to?: Date;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
    shouldBeSentToMisa?: boolean;
}
