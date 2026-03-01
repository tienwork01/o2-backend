import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ConsultationPreventionFormFilter {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
  visitId?: string;

  @ApiProperty({
    required: true,
  })
  @IsString()
  patientId: string;
}