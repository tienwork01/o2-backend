import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ConsultationPreventionFormMobileFilter {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
  visitId?: string;
}

