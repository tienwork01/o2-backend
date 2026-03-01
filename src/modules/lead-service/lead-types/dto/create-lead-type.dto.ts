import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateLeadTypeDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Hot lead', required: true })
    name: string;

  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({ example: 10, required: true })
    minPoint: number;

  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({ example: 100, required: true })
    maxPoint: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ example: '#659EEA', required: false })
    color: string;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ example: true, required: true })
    isActive: boolean;
}

export class UpdateLeadTypeDto extends PartialType(CreateLeadTypeDto) {}
