import { IsArray, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class ConsultationPreventionFormByResultsFilter {
  @ApiProperty({
    type: [String],
    example: ['RESULT_3_1', 'RESULT_3_2'],
    description: 'Array of result codes, can be passed as comma-separated string or array',
  })
  @Transform(({ value }) => {
    if (Array.isArray(value)) {
      return value;
    }
    if (typeof value === 'string') {
      return value.split(',').map((v: string) => v.trim()).filter((v: string) => v.length > 0);
    }
    return [];
  })
  @IsArray()
  @IsString({ each: true })
  results: string[];
}

