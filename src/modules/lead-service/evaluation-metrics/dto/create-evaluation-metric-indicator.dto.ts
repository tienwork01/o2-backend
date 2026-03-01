import { ValidateConst } from '@n-constants';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
} from 'class-validator';

export class CreateEvaluationMetricIndicatorDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Khách trả lời trong vòng 0-5 phút', required: true })
    name: string;

  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({ example: 10, required: true })
    point: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 1, required: true })
    metricId: number;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ example: true, required: true })
    isActive: boolean;
}

export class UpdateEvaluationMetricIndicatorDto extends PartialType(CreateEvaluationMetricIndicatorDto) {}
