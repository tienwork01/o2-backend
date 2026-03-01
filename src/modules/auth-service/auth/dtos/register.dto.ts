import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsNumber, IsString, IsOptional,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class RegisterDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 1 })
    platformId: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '0123456799' })
    phone: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'tester' })
    name: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '123456' })
    password: string;

  @IsNumber()
  @IsOptional()
  @ApiProperty({ example: 1 })
    code?: number;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'Tester BD' })
    legalName?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'test@gmail.com' })
    email?: string;

  @IsNumber()
  @IsOptional()
  @ApiProperty({ example: 123456 })
    otp?: number;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => new Date(value).toISOString())
  @ApiProperty({ example: '2021-09-09T07:00:00.000Z' })
    otpExpiredAt?: Date;
}
