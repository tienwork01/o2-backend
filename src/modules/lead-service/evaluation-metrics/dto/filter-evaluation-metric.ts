import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class FilterEvaluationMetricDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search: string;
}
