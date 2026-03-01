import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class OtpDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 1 })
    platformId: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '0123456789' })
    phone: string;

  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 1234 })
    otp: number;
}
