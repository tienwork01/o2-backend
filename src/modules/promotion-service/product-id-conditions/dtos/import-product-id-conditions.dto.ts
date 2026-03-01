import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
} from 'class-validator';

export class ImportProductIdConditionsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({ example: 'abc' })
    sku?: string;
}
