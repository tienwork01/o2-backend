import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsHexColor,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
} from 'class-validator';

export class CreateTierDto {
  @ApiProperty({ example: 'Bạc' })
  @IsNotEmpty()
  @IsString()
    name: string;

  @ApiProperty({ example: '#659EEA' })
  @IsHexColor()
  @IsNotEmpty()
    color: string;

  @ApiProperty({
    example: true,
    description: 'Boolean value indicating whether to enable (true) or disable (false) the tier.',
  })
  @IsNotEmpty()
  @IsBoolean()
    isActive: boolean;

  @ApiProperty({ example: '2024-04-08T09:39:42.95' })
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
    startDate: Date;

  @ApiProperty({ example: '2024-04-08T09:39:42.95' })
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'to'))
    endDate: Date;

  @ApiProperty({ example: 5000000 })
  @IsNumber()
  @Min(ValidateConst.TRANSACTION_VALUE.MIN)
    maxAccumulatedPoint: number;

  @ApiProperty({ example: 0 })
  @IsNumber()
  @Min(ValidateConst.TRANSACTION_VALUE.MIN)
    minAccumulatedPoint: number;
}
