import { parseToISODate } from '@n-utils';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreatePriceDto {
  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    productId!: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    supplierId!: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    vatId: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    price: number;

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

export class ImportPriceDto extends OmitType(CreatePriceDto, ['productId', 'start', 'end'] as const) {
  @IsNotEmpty()
  @IsString()
    productSku!: string;

  @ApiProperty({ example: '2024-04-09' })
  @IsNotEmpty()
  @IsString()
    productName!: string;

  @ApiProperty({ example: '2024-04-09' })
  @IsOptional()
  @IsString()
    start?: string;

  @ApiProperty({ example: '2024-04-09' })
  @IsOptional()
  @IsString()
    end?: string;
}

export type ImportPriceResponse = {
  productId: number;
  productSku: string;
  productName: string;
  supplierId: number;
  supplierName: string;
  vatId: number;
  vatName: string;
  vatRate: number;
  price: number;
  start: Date;
  end: Date;
  isActive: boolean;
  errorMessage?: string;
};
