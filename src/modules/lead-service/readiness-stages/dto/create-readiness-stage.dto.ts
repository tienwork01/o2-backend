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

export class CreateReadinessStageDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Đề xuất dịch vụ', required: true })
    name: string;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @ApiProperty({ example: 0, required: true })
    minScore: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @ApiProperty({ example: 10, required: false })
    maxScore?: number;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ApiProperty({ example: 'Tư vấn combo ưu đãi', required: false })
    nextAction?: string;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ example: true, required: true })
    isActive: boolean;
}
