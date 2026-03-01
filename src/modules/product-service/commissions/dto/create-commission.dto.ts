import {
  IsIn,
  IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateCommissionDto {
  @IsNotEmpty()
  @Min(ValidateConst.OBJECT_ID.min)
  @IsInt()
  @ApiProperty({ required: true })
    typeId: number;

  @IsNotEmpty()
  @Min(ValidateConst.OBJECT_ID.min)
  @IsInt()
  @ApiProperty({ required: true })
    productId: number;

  @IsNotEmpty()
  @Min(ValidateConst.OBJECT_ID.min)
  @IsInt()
  @ApiProperty({ required: true })
    titleId: number;

  @IsNotEmpty()
  @Min(ValidateConst.COMMISSION_RATE.min)
  @Max(ValidateConst.COMMISSION_RATE.max)
  @IsNumber()
  @ApiProperty({ required: true })
    commissionRate: number;

  @IsNotEmpty()
  @Min(ValidateConst.AMOUNT.min)
  @IsInt()
  @ApiProperty({ required: true })
    commissionCash: number;

  @ApiProperty({ example: '2024-04-08T09:39:42.95' })
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
    start: Date;

  @ApiProperty({ example: '2024-04-08' })
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
    end?: Date;

  @ApiProperty({
    required: true,
    example: 'override | strict',
    description: '(override | strict). The mode of operation. Can be "override" to replace existing data, or "strict" to throw an error if data exists.',
  })
  @IsOptional()
  @IsIn(['override', 'strict'], { message: 'Mode invalid' })
    mode: 'override' | 'strict';

  constructor() {
    this.mode = 'strict';
  }
}

export class ImportCommissionDto extends OmitType(CreateCommissionDto, ['productId', 'end', 'start'] as const) {
  @IsNotEmpty()
  @IsString()
    productSku!: string;

  @IsNotEmpty()
  @IsString()
    productName!: string;

  @ApiProperty({ example: '2021-01-01' })
  @IsNotEmpty()
  @IsString()
    start: string;

  @ApiProperty({ example: '2021-01-01' })
  @IsOptional()
  @IsString()
    end: string;
}

export type CreateCommissionParams = {
  typeId: number;
  productId: number;
  titleId: number;
  commissionRate: number;
  commissionCash: number;
  start: Date;
  end?: Date;
  creatorId: number;
  creatorName: string;
  mode?: 'override' | 'strict';
};

export type ImportCommissionParams = {
  productSku: string;
  productName: string;
  typeId: number;
  titleId: number;
  commissionRate: number;
  commissionCash: number;
  start: string;
  end?: string;
  mode?: 'override' | 'strict';
  errorMessage?: string;
};

export type ImportProductPriceResponse = {
  productId: number;
  productSku: string;
  productName: string;
  typeId: number;
  commissionTypeName: string;
  commissionTypeColor: string;
  titleId: number;
  titleName: string;
  titleColor: string;
  commissionRate: number;
  commissionCash: number;
  start: Date;
  end: Date;
  isActive: boolean;
};
