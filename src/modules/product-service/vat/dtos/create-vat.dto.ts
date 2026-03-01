import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty, IsString, IsOptional, IsBoolean, IsNumber,
} from 'class-validator';

export class CreateVatDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'Thue 0%' })
    name: string;

  @Transform(({ value }) => Number(value))
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 0 })
    rate: number;

  @ApiProperty({
    example: 'true',
    description: 'Filter by isActive. Accepts true or false as strings.',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') {
      return true;
    }
    if (value === 'false') {
      return false;
    }
    return value;
  })
    isActive?: boolean;
}
