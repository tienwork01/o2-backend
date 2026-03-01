import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { MobileAppStatus } from '@prisma/client';
import { CreateCustomerDto, type CreateCustomerParams } from './create-customer.dto';

export class UpdateCustomerDto extends PartialType(CreateCustomerDto) {
  @IsOptional()
  @IsEnum(MobileAppStatus)
  @ApiProperty({ enum: MobileAppStatus, required: false })
    mobileAppStatus?: MobileAppStatus;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    mobileAppReason?: string;
}

export type UpdateCustomerParams = Omit<Partial<CreateCustomerParams>, 'appPassword'>;
