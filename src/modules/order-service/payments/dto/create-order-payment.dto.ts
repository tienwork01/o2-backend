import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsInt, IsString, IsNumber, Min,
} from 'class-validator';

export class CreateOrderPaymentDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
    orderId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
    paymentMethodId: number;

  @ApiProperty({ example: 1000 })
  @IsNotEmpty()
  @IsNumber()
  @Min(0)
    amount: number;

  @ApiProperty({ example: 'REF12345' })
  @IsNotEmpty()
  @IsString()
    referenceCode: string;
}
