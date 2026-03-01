import { ValidateConst } from '@n-constants';
import { IsOptionalEmail } from '@n-middlewares/validator.middleware';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { OrderType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDefined,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min, ValidateNested,
} from 'class-validator';
import {
  CreateOrderItemDto, CreateOrderItemWithBarcodesDto, CreateOrderItemWithPromotionsAndBarcodesDto, CreateOrderItemWithPromotionsDto,
} from './create-order-item.dto';

export class CreateOrderDto {
  @IsEnum(OrderType)
  @IsNotEmpty()
  @ApiProperty({
    description: 'Chỉ có thể là SO hoặc SOR',
    example: 'SO',
    enum: OrderType,
  })
    orderType: OrderType;

  @ApiProperty()
  @IsOptional()
  @IsString()
    referenceCode?: string;

  @ApiProperty({ example: 123 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    customerId: number;

  @ApiProperty({ example: 'John Doe' })
  @IsNotEmpty()
  @IsString()
    customerName: string;

  @ApiProperty({ example: '123456789' })
  @IsString()
    customerPhone: string;

  @ApiProperty({ example: 39, required: true, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    customerGroupId: number;

  @ApiProperty({ example: 39, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    customerTierId: number;

  @ApiProperty({ example: 'john.doe@example.com', required: false })
  @IsOptional()
  // @IsOptionalEmail()
    customerEmail?: string;

  @ApiProperty({ example: 1, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    branchId: number;

  @ApiProperty({ example: 1, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    warehouseId: number;

  @ApiProperty({ example: 10000 })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    totalAmount: number;

  @ApiProperty({ example: 'Some Province', required: false })
  @IsOptional()
  @IsString()
    province?: string;

  @ApiProperty({ example: 'Some District', required: false })
  @IsOptional()
  @IsString()
    district?: string;

  @ApiProperty({ example: 'Some Ward', required: false })
  @IsOptional()
  @IsString()
    ward?: string;

  @ApiProperty({ example: '123 Main St', required: false })
  @IsOptional()
  @IsString()
    address?: string;

  @ApiProperty({ example: 'Some Company Name', required: false })
  @IsOptional()
  @IsString()
    companyName?: string;

  @ApiProperty({ example: '123456789', required: false })
  @IsOptional()
  @IsString()
    taxCode?: string;

  @ApiProperty({ example: '123 Corporate Blvd', required: false })
  @IsOptional()
  @IsString()
    companyAddress?: string;

  @ApiProperty({ example: 'corporate@example.com', required: false })
  @IsOptional()
  // @IsOptionalEmail()
    companyEmail?: string;

  @ApiProperty({ example: 1, type: Number, required: false })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    orderChannelId?: number;

  @ValidateNested()
  @IsDefined()
  @Type(() => CreateOrderItemDto)
  @ApiProperty({ type: [CreateOrderItemDto] })
    orderItems: CreateOrderItemDto[];
}

export class CreateOrderWithPromotionsDto extends OmitType(CreateOrderDto, ['orderItems']) {
  @ValidateNested()
  @IsDefined()
  @Type(() => CreateOrderItemWithPromotionsDto)
  @ApiProperty({ type: [CreateOrderItemWithPromotionsDto] })
    orderItems: CreateOrderItemWithPromotionsDto[];

  @ApiProperty({ type: [Number], required: false })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
    promotionIds?: number[];

  @ApiProperty({ type: [Number], required: false })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
    voucherIds?: number[];

  @ApiProperty({ example: 10000, required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    voucherAmount?: number;
}

export class CreateOrderWithBarcodesDto extends OmitType(CreateOrderDto, ['orderItems']) {
  @Type(() => CreateOrderItemWithBarcodesDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateOrderItemWithBarcodesDto] })
    orderItems: CreateOrderItemWithBarcodesDto[];

  @ApiProperty({ example: 1, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    stockZoneId: number;
}

export class CreateOrderWithPromotionsAndBarcodesDto extends OmitType(CreateOrderWithPromotionsDto, ['orderItems']) {
  @Type(() => CreateOrderItemWithPromotionsAndBarcodesDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateOrderItemWithPromotionsAndBarcodesDto] })
    orderItems: CreateOrderItemWithPromotionsAndBarcodesDto[];

  @ApiProperty({ example: 1, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    stockZoneId: number;
}
