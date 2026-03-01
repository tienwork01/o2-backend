import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
} from 'class-validator';

export class UpdateDoctorAdviceDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: true,
    type: String,
  })
    advice: string;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive: boolean;
}
