import { OTP_CODE_LENGTH } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { OtpDeliveryMethod } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty, IsNumber, IsString, Length,
} from 'class-validator';

export class RequestOtpToSignInDto {
  @ApiProperty({
    default: 1,
  })
  @IsNumber()
  @IsNotEmpty()
    platformId: number;

  @ApiProperty({
    default: '0987654321',
  })
  @IsString()
  @Transform(({ value }) => value?.trim())
  @IsNotEmpty()
    phone: string;
}

export class RequestOtpToSignInV2Dto extends RequestOtpToSignInDto {
  @IsEnum(OtpDeliveryMethod)
  @IsNotEmpty()
  @ApiProperty({
    description: 'Chỉ có thể là SMS hoặc EMAIL hoặc ZALO',
    example: 'SMS',
    enum: OtpDeliveryMethod,
  })
    otpDeliveryMethod?: OtpDeliveryMethod;
}

export class CustomerLoginDto extends RequestOtpToSignInDto {
  @ApiProperty({
    default: '1234',
  })
  @IsString()
  @Length(OTP_CODE_LENGTH, OTP_CODE_LENGTH)
  @IsNotEmpty()
    otpCode: string;
}

export class RefreshTokenDto {
  @ApiProperty({
    default: '1234',
  })
  @IsString()
  @IsNotEmpty()

    refreshToken: string;
}
