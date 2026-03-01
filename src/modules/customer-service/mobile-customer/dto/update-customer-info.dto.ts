import { ValidateConst } from '@n-constants';
import { OtpDeliveryMethod } from '@n-database/kysely/enums';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpdateCustomerInfoDto {
  @ApiProperty({ example: 'Customer 1' })
  @IsOptional()
  @IsString()
    name: string;

  @IsEnum(OtpDeliveryMethod)
  @IsOptional()
  @ApiProperty({
    description: 'Chỉ có thể là SMS hoặc EMAIL hoặc ZALO',
    example: 'SMS',
    enum: OtpDeliveryMethod,
  })
    otpDeliveryMethod: OtpDeliveryMethod;

  @ApiProperty()
  @IsOptional()
  @IsString()
    avatarUrl?: string;

  @ApiProperty({ example: '2021-01-01' })
  @Transform(({ value }) => (value ? parseToISODate(value) : null))
  @IsOptional()
    studentDueDate?: Date;

  @ApiProperty({ example: '0123456789' })
  @IsOptional()
  @IsString()
    identificationNumber?: string;

  @ApiProperty({ example: 'Male' })
  @IsOptional()
  @IsString()
    sex?: string;

  @ApiProperty({ example: '2021-01-01' })
  @Transform(({ value }) => (value ? parseToISODate(value) : null))
  @IsOptional()
    birth?: Date;

  @ApiProperty({ example: 'Hà Nội' })
  @IsOptional()
  @IsString()
    province?: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsOptional()
  @IsString()
    district?: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsOptional()
  @IsString()
    ward?: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsOptional()
  @IsString()
    address?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    referrerCustomerId?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    contactChannelId?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    companySourceId?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
    ethnicity?: string;

  @ApiProperty({ example: 'customer@example.com' })
  @IsOptional()
  @IsString()
    email?: string;
}
