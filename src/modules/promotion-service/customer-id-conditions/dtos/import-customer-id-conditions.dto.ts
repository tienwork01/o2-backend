import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class ImportCustomerIdConditionsDto {
  @IsNotEmpty()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 123 })
    customerId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ example: 'abc' })
    customerName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ example: 'abc' })
    customerPhone?: string;
}
