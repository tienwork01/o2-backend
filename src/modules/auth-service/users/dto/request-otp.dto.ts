import { ApiProperty } from '@nestjs/swagger';
import { OtpDeliveryMethod } from '@prisma/client';
import { IsEnum, IsNotEmpty } from 'class-validator';

export class RequestOtpDto {
  @IsNotEmpty()
  @IsEnum(OtpDeliveryMethod)
  @ApiProperty({
    description: 'Chỉ có thể là SMS hoặc EMAIL hoặc ZALO',
    example: 'SMS',
    enum: OtpDeliveryMethod,
  })
    otpDeliveryMethod: OtpDeliveryMethod;
}
