import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateDoctorAdviceDto {
  @IsNotEmpty()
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
