import {
  IsIn,
  IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateLoyaltyPointDto {
  @IsNotEmpty()
  @Min(ValidateConst.OBJECT_ID.min)
  @IsInt()
  @ApiProperty({ required: true })
    productId: number;

  @IsNotEmpty()
  @Min(ValidateConst.OBJECT_ID.min)
  @IsInt()
  @ApiProperty({ required: true })
    tierId: number;

  @IsNotEmpty()
  @Min(ValidateConst.POINT_ACCUMULATION_RATE.min)
  @Max(ValidateConst.POINT_ACCUMULATION_RATE.max)
  @IsNumber()
  @ApiProperty({ required: true })
    earningRate: number;

  @ApiProperty({ example: '2024-04-08' })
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

export class ImportLoyaltyPointDto extends OmitType(CreateLoyaltyPointDto, ['productId', 'end', 'start'] as const) {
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

export type CreateLoyaltyPointParams = {
  tierId: number;
  productId: number;
  earningRate: number;
  start: Date;
  end?: Date;
  creatorId: number;
  creatorName: string;
  mode?: 'override' | 'strict';
};

export type ImportLoyaltyPointParams = {
  productSku: string;
  productName: string;
  tierId: number;
  earningRate: number;
  start: string;
  end: string;
  mode?: 'override' | 'strict';
  errorMessage?: string;
};

export type ImportProductPriceResponse = {
  productId: number;
  productSku: string;
  productName: string;
  tierId: number;
  tierName: string;
  tierColor: string;
  earningRate: number;
  start: Date;
  end: Date;
  isActive: boolean;
};
