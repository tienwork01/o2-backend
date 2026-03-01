import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { CustomerLoyaltyPointTransactionType } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsString,
  Min,
} from 'class-validator';

export class CreateLoyaltyPointTransactionDto {
  @ApiProperty({ example: 123 })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    customerId: number;

  @ApiProperty({ example: 1, type: Number })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    tierId: number;

  @ApiProperty({ example: 1, type: Number })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    orderId: number;

  @ApiProperty()
  @IsString()
    orderCode: string;

  @IsEnum(CustomerLoyaltyPointTransactionType)
  @ApiProperty({
    enum: CustomerLoyaltyPointTransactionType,
  })
    type: CustomerLoyaltyPointTransactionType;

  @ApiProperty({ example: 10000 })
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    accumulatedPoint: number;

  @ApiProperty({ example: 10000 })
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    loyaltyPoint: number;
}
