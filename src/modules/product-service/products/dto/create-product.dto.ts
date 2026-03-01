import { ValidateConst } from '@n-constants';
import { IsAlphaNumericString, TransformRemark } from '@n-decorators';
import { CreateProductConsumableDto, CreateProductConsumableParams } from '@n-modules/product-service/product-consumables/dto/create-product-consumable.dto';
import { ApiProperty } from '@nestjs/swagger';
import { CommissionUnit, MedicineType, ProductGroup } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty, IsNumber, IsOptional,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateComboDto, CreateComboParams } from '../../combos/dto/create-combo.dto';

export class CreateProductDto {
  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    imageUrl: string;

  @IsOptional()
  @IsString()
  @TransformRemark()
  @IsAlphaNumericString()
  @Length(
    ValidateConst.OLD_CODE.minLength,
    ValidateConst.CODE.maxLength,
  )
  @ApiProperty({ required: false })
    sku?: string;

  @IsOptional()
  @IsString()
  @TransformRemark()
  @IsAlphaNumericString()
  // @Length(
  //   ValidateConst.CODE.minLength,
  //   ValidateConst.CODE.maxLength,
  // )
  @ApiProperty({ required: false })
    barcode?: string;

  @IsNotEmpty()
  @IsString()
  @TransformRemark()
  @ApiProperty({ required: true, example: 'Product name' })
    name!: string;

  @IsOptional()
  @IsString()
  @TransformRemark()
  @ApiProperty({ required: false })
    technicalName?: string;

  @IsOptional()
  @IsString()
  @TransformRemark()
  @ApiProperty({ required: false, example: 'Product accounting name' })
    accountingName?: string;

  @IsOptional()
  @IsString()
  @TransformRemark()
  @ApiProperty({ required: false, example: 'Printing name' })
    printingName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, example: 'Product reference code' })
    referenceCode?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    description?: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    categoryId?: number;

  @IsNotEmpty()
  @IsInt()
  @ApiProperty({ required: true, example: 1 })
  @Min(ValidateConst.OBJECT_ID.min)
    productTypeId!: number;

  @IsOptional()
  @IsNumber()
  @ApiProperty({ required: false })
    averageCompletionTime?: number;

  @IsNotEmpty()
  @IsInt()
  @ApiProperty({ required: true, example: 1 })
  @Min(ValidateConst.OBJECT_ID.min)
    uomId!: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    originCountry?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    volume?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    weight?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    shippingWeight?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    packagingSpecification?: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.VALUE.min)
  @ApiProperty({ required: false })
    packagingSpecificationNumber?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    utility?: string;

  @IsOptional()
  @IsNumber()
  @ApiProperty({ required: false })
    estimatedUsageTime?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    usageFrequency?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    instruction?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    indication?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    unwantedEffectAndCountermeasure?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    ingredient?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    note?: string;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({ required: false })
    isActive?: boolean;

  @IsNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => CreateComboDto)
  @ApiProperty({
    type: [CreateComboDto],
    required: false,
  })
    items?: CreateComboDto[];

  @IsBoolean()
  @ApiProperty({ required: true })
    isVip: boolean;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    mobileName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    usage?: string;

  @IsNotEmpty()
  @IsInt()
  @ApiProperty({ required: true, example: 1 })
  @Min(ValidateConst.OBJECT_ID.min)
    dosageUnitId!: number;

  @IsOptional()
  @IsInt()
  @ApiProperty({ required: false, example: 1 })
    brandId?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: true })
    group: ProductGroup;

  @IsEnum(CommissionUnit)
  @IsOptional()
  @ApiProperty({ required: false, enum: CommissionUnit })
    commissionUnit?: CommissionUnit;

  @IsOptional()
  @IsInt()
  @ApiProperty({ required: false, example: 1 })
    routineId?: number;

  @IsOptional()
  @IsInt()
  @ApiProperty({ required: false, example: 1 })
    distributionChannelId?: number;

  @IsArray()
  @IsOptional()
  @ApiProperty({ example: [1, 2] })
    pathologyIds: number[];

  @IsArray()
  @IsOptional()
  @ApiProperty({ example: [1, 2] })
    benefitIds: number[];

  @IsOptional()
  @IsInt()
  @ApiProperty({ required: false, example: 1 })
    supplierId?: number;

  @IsArray()
  @IsOptional()
  @ApiProperty({ example: [1, 2] })
    activeIngredientIds: number[];

  @IsOptional()
  @IsNumber()
  @ApiProperty({ required: false })
    accumulatedDose?: number;

  @IsOptional()
  @IsEnum(MedicineType)
  @ApiProperty({ required: false, enum: MedicineType })
    medicineType?: MedicineType;
  
  @ValidateNested({ each: true })
  @Type(() => CreateProductConsumableDto)
  @ArrayMaxSize(ValidateConst.ARRAY.maxLength)
  @IsArray()
  @ApiProperty({
    type: [CreateProductConsumableDto],
    required: false,
  })
    consumableItems?: CreateProductConsumableDto[];

  @IsOptional()
  @IsInt()
  @ApiProperty({ required: false, example: 1 })
    consumableId?: number;

  @IsOptional()
  @ApiProperty({ required: false, example: 1 })
  @Min(ValidateConst.VALUE.min)
    totalConsumptionUnit?: number;
}

export type CreateProductParams = {
  imageUrl: string;
  sku?: string;
  barcode?: string;
  name: string;
  technicalName?: string;
  mobileName?: string;
  accountingName?: string;
  printingName?: string;
  referenceCode?: string;
  description?: string;
  categoryId?: number;
  productTypeId: number;
  averageCompletionTime?: number;
  uomId: number;
  originCountry?: string;
  volume?: string;
  weight?: string;
  shippingWeight?: string;
  packagingSpecification?: string;
  packagingSpecificationNumber?: number;
  utility?: string;
  estimatedUsageTime?: number;
  usageFrequency?: string;
  instruction?: string;
  group: ProductGroup;
  usage?: string;
  isVip: boolean;
  indication?: string;
  unwantedEffectAndCountermeasure?: string;
  ingredient?: string;
  note?: string;
  isActive?: boolean;
  items?: CreateComboParams[];
  dosageUnitId: number;
  brandId?: number;
  routineId?: number;
  commissionUnit?: CommissionUnit;
  supplierId?: number;
  activeIngredientIds?: number[];
  accumulatedDose?: number;
  medicineType?: MedicineType;
  consumableItems?: CreateProductConsumableParams[];
  consumptionPerUnit?: number;
};
