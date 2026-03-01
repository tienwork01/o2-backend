import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateAcneLevelDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Mức độ 1', required: true })
  name: string;

  @IsNotEmpty()
  @IsNumber()
  @IsInt()
  @Min(0)
  @ApiProperty({ example: 1, required: true })
  minScore: number;

  @IsOptional()
  @IsNumber()
  @IsInt()
  @Min(0)
  @ApiProperty({ example: 100, required: false })
  maxScore?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ example: 'Mô tả mức độ', required: false })
  description?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ example: '#659EEA', required: false })
  color?: string;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ example: true, required: true })
  isActive: boolean;
}
