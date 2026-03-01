import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsString, IsOptional, IsArray, IsBoolean, IsEmail,
  IsNumber,
} from 'class-validator';

export class CreateUserDto {
  // @IsNumber()
  // @IsNotEmpty()
  // @ApiProperty({ example: 1 })
  //   platformId: number;

  @IsString()
  // @IsMobilePhone('vi-VN')
  @IsNotEmpty()
  @ApiProperty({ example: '0123456799' })
  phone: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'tester' })
  name: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'https://www.example.com/image.jpg' })
  avatarUrl: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '123456' })
  password: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 1 })
  code: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'Tester BD' })
  legalName: string;

  @IsString()
  @IsEmail({}, { message: 'EMAIL_IS_INVALID' })
  @IsOptional()
  @ApiProperty({ example: 'test@gmail.com' })
  email: string;

  // @IsNumber()
  // @IsOptional()
  // @ApiProperty({ example: 123456 })
  //   otp: number;

  // @IsString()
  // @IsOptional()
  // @Transform(({ value }) => new Date(value).toISOString())
  // @ApiProperty({ example: '2021-09-09T07:00:00.000Z' })
  //   otpExpiredAt: Date;

  @IsArray()
  @IsOptional()
  @ApiProperty({ example: [1, 2] })
  categoryIds: number[];

  @IsArray()
  @IsOptional()
  @ApiProperty({ example: [1] })
  roleIds: number[];

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
  isActive: boolean;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '21758' })
  ipPhone: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'ABCDEF' })
  prescriptionInterconnectCode: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '123456' })
  prescriptionInterconnectPassword: string;

  @IsNumber()
  @IsOptional()
  @ApiProperty({ example: 10.005 })
  maxCustomerPerHour: number;

  @IsNumber()
  @IsOptional()
  @ApiProperty({ example: 10.005 })
  maxCustomerPerSlot: number;
}
