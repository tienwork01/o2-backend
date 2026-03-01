import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsDefined,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min, ValidateNested,
} from 'class-validator';
import { parseToISODate } from '@n-utils/common.util';
import { PromotionStatus } from '@prisma/client';
import { TransformToBoolean } from '@n-decorators';

export class UpdateVoucherDto {
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 123 })
    id: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 123 })
    productId?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ example: 'abc' })
    productName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ example: 'abc' })
    sku?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.QUANTITY.min)
  @ApiProperty({ example: 123 })
    minQuantity?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @ApiProperty({ example: 123 })
    maxQuantity?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @ApiProperty({ example: 10000 })
    discountAmount?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 10 })
    discountRate?: number;
}

export class UpdatePromotionDto {
  @IsOptional()
  @IsString()
  @ApiProperty()
    code?: string;

  @IsString()
    name: string;

  @IsOptional()
  @IsString()
  @IsOptional()
    description?: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.AMOUNT.min)
    budget: number;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value))
  @IsDate()
    startDate: Date;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value))
  @IsDate()
    endDate: Date;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
    appliedWithOtherTypes: boolean;

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    branchIds?: number[];

  @IsOptional()
  @ValidateNested({ each: true })
  @IsDefined()
  @Type(() => UpdateVoucherDto)
  @ApiProperty({ type: [UpdateVoucherDto] })
    vouchers: UpdateVoucherDto[];

  @IsEnum(PromotionStatus)
  @IsNotEmpty()
  @ApiProperty({
    enum: PromotionStatus,
  })
    promotionStatus: PromotionStatus;

  @IsOptional()
  @IsIn(['ALL', 'GROUP', 'TIER', 'SPECIFIC'])
  @ApiProperty({
    enum: ['ALL', 'GROUP', 'TIER', 'SPECIFIC'],
  })
    customerType: 'ALL' | 'GROUP' | 'TIER' | 'SPECIFIC';

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    customerGroupIds?: number[];

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    customerTierIds?: number[];

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    createdCustomerIds?: number[];

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    deletedCustomerIds?: number[];

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    deletedVoucherIds?: number[];

  @IsOptional()
  @IsIn(['ALL', 'BRAND', 'CATEGORY', 'SPECIFIC'])
  @ApiProperty({
    enum: ['ALL', 'BRAND', 'CATEGORY', 'SPECIFIC'],
  })
    productConditionType: 'ALL' | 'BRAND' | 'CATEGORY' | 'SPECIFIC';

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    productCategoryIds?: number[];

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    createdProductIds?: number[];

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    deletedProductIds?: number[];

  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    // example: ['1', '2'],
  })
    productBrandIds?: number[];
}

export class UpdateSpentAmountInPromotionsDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    promotionId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.VALUE.min)
    spentAmount: number;
}
