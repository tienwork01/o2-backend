import { ValidateConst } from '@n-constants';
import { TransformToAnyArray, TransformToArrayOfNumbers } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { PurchasingOrderStatus, PurchasingOrderType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsArray,
  IsInt, IsOptional, IsString, Min,
} from 'class-validator';

export class FilterPurchasingOrderDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm sản phẩm theo mã hoặc tên phiếu',
  })
    search?: string;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    supplierIds?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    creatorIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày được tạo',
    type: String,
  })
    createdFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày được tạo',
    type: String,
  })
    createdTo?: Date;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    warehouseIds?: number[];

  @IsOptional()
  @IsArray()
  @IsEnum(PurchasingOrderStatus, { each: true })
  @TransformToAnyArray()
  @ApiProperty({
    required: false,
    enum: PurchasingOrderStatus,
    isArray: true,
    type: [PurchasingOrderStatus],
  })
    statuses?: PurchasingOrderStatus[];

  @IsOptional()
  @IsEnum(PurchasingOrderType)
  @ApiProperty({
    required: false,
    enum: PurchasingOrderType,
  })
    orderType?: PurchasingOrderType;

  @IsOptional()
  @IsArray()
  @TransformToAnyArray()
  @IsString({ each: true })
  @ApiProperty({
    required: false,
  })
    skus?: string[];
}

export type FilterPurchasingOrderParams = Omit<FilterPurchasingOrderDto, keyof PaginationParamsDto>;
