import { ValidateConst } from '@n-constants';
import { UsagePeriodUnit } from '@n-database/kysely/enums';
import { TransformToBoolean } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt, IsNotEmpty, IsString, IsArray, ValidateNested, Min,
  IsOptional,
  Max,
  IsBoolean,
  IsEnum,
  IsNumber,
} from 'class-validator';

export class CreatePrescriptionItemComponentOptionDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    productId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    productName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    sku: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    quantity: number;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ required: true })
    isActivePrescriptionProduct: boolean;
}

export class CreatePrescriptionItemComponentDto {
  @IsOptional()
  @ApiProperty({ required: true })
    selectedIndex: number;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePrescriptionItemComponentOptionDto)
  @ApiProperty({ required: true, type: [CreatePrescriptionItemComponentOptionDto] })
    options: CreatePrescriptionItemComponentOptionDto[];
}

export class CreatePrescriptionItemDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    productId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    productName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    sku: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    uomId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    uomName: string;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @ApiProperty({ required: true })
    sellingPrice: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    quantity: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    morningDosage?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    noonDosage?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    afternoonDosage?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    eveningDosage?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    usageInstructions?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    doctorNotes?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @ApiProperty({ required: true })
    originalPrice: number = 0;

  @ApiProperty({ example: 0 })
  @Type(() => Number)
  @IsOptional()
  @Min(ValidateConst.VAT_RATE.min)
  @Max(ValidateConst.VAT_RATE.max)
    vatRate: number;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({ required: false })
    isAdditionalItemFromOrder?: boolean;

  @IsOptional()
  @IsNumber()
  @ApiProperty({ required: false })
    usageDaysPerPeriod?: number;

  @IsOptional()
  @IsEnum(UsagePeriodUnit)
  @ApiProperty({ required: false })
    usagePeriodUnit?: UsagePeriodUnit;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePrescriptionItemComponentDto)
  @ApiProperty({
    required: false,
    type: [CreatePrescriptionItemComponentDto],
    example: [{
      selectedIndex: 0,
      options: [{
        productId: 1,
        productName: 'Product 1',
        sku: 'SKU1',
        quantity: 1,
      }],
    }],
  })
    components?: CreatePrescriptionItemComponentDto[];
}

export class CreatePrescriptionDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    visitId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    branchId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    warehouseId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    customerGroupId: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePrescriptionItemDto)
  @ApiProperty({
    type: [CreatePrescriptionItemDto],
    required: true,
  })
    items: CreatePrescriptionItemDto[];
}
