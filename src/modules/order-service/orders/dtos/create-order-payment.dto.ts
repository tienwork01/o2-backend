import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty, IsInt, IsString, IsNumber,
  ValidateNested,
  Min,
} from 'class-validator';

export class BasePaymentDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
    paymentMethodId: number;

  @ApiProperty({ example: 1000 })
  @IsNotEmpty()
  @IsNumber()
    amount: number;

  @ApiProperty({ example: 'REF12345' })
  @IsNotEmpty()
  @IsString()
    referenceCode: string;
}

export class CreateOrderPaymentDto extends BasePaymentDto {}

export class ChangePaymentMethodDto extends BasePaymentDto {}

export class ChangePaymentMethodAndCashierDto {
  @Type(() => ChangePaymentMethodDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [ChangePaymentMethodDto] })
    orderPayments: ChangePaymentMethodDto[];

  @ApiProperty({ example: '1' })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    cashierId?: number;

  @ApiProperty({ example: 'Cashier 1' })
  @IsString()
    cashierName?: string;
}
