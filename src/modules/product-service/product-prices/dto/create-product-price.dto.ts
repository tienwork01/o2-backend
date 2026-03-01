import { parseToISODate } from '@n-utils';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty, IsNumber, IsOptional,
  IsString,
} from 'class-validator';

export class CreateProductPriceDto {
  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    productId!: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    branchId: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    customerGroupId: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    vatId: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    originalPrice: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    sellingPrice: number;

  @ApiProperty({ example: '2024-04-08T09:39:42.95' })
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
    start: Date;

  @ApiProperty({ example: '2024-04-09' })
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
    end?: Date;

  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
    isActive: boolean;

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

export class ImportProductPriceDto extends OmitType(CreateProductPriceDto, ['productId', 'start', 'end'] as const) {
  @IsNotEmpty()
  @IsString()
    productSku!: string;

  @IsNotEmpty()
  @IsString()
    productName!: string;

  @ApiProperty({ example: '2024-04-09' })
  @IsNotEmpty()
  @IsString()
    start: string;

  @ApiProperty({ example: '2024-04-09' })
  @IsOptional()
  @IsString()
    end?: string;
}

export type ImportProductPriceParams = {
  productSku: string;
  productName: string;
  branchId: number;
  customerGroupId: number;
  vatId: number;
  originalPrice: number;
  sellingPrice: number;
  start: string;
  end?: string;
  isActive?: boolean;
  mode?: 'override' | 'strict';
  errorMessage?: string;
};

export type ImportProductPriceResponse = {
  productId: number;
  productSku: string;
  productName: string;
  branchId: number;
  branchName: string;
  branchColor: string;
  customerGroupId: number;
  customerGroupName: string;
  customerGroupColor: string;
  vatId: number;
  vatName: string;
  originalPrice: number;
  sellingPrice: number;
  start: Date;
  end: Date;
  isActive: boolean;
};
