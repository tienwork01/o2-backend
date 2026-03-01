import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class UpdatePrescriptionProductDto {
  @IsOptional()
  @IsBoolean()
  @ApiProperty({ required: false })
    isActive?: boolean;
}
