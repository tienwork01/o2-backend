import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty, IsNumber, IsOptional,
} from 'class-validator';

export class UploadSignatureDto {
  @ApiProperty({ type: 'number', example: 1234 })
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @IsNotEmpty()
    otp: number;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    example: '2024-12-01',
  })
    expiredAt?: Date;
}
