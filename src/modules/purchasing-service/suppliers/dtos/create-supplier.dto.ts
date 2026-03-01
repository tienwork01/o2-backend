import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateSupplierDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ example: 'Supplier Name' })
    name: string;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ example: 'Supplier Code' })
    code: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ example: 'Contact Name' })
    contactName?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ example: '0123456789' })
    contactPhone?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ example: 'supplier@email.com' })
    contactEmail?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ example: '123456789' })
    taxCode?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '123 Street Address' })
    address?: string;

  @ApiProperty({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    parentSupplierId?: number;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive?: boolean;
}
