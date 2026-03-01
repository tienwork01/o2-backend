import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateServiceWalletDto {
  @ApiProperty({ example: 123 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    customerId: number;

  @ApiProperty({ example: 'John Doe' })
  @IsNotEmpty()
  @IsString()
    customerName: string;

  @ApiProperty({ example: '123456789' })
  @IsString()
    customerPhone: string;

  @ApiProperty({ example: 1, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    productId: number;

  @ApiProperty({ example: '123456789' })
  @IsNotEmpty()
  @IsString()
    productName: string;

  @ApiProperty({ example: 1, type: Number })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    comboId?: number;

  @ApiProperty({ example: '123456789' })
  @IsOptional()
  @IsString()
    comboName?: string;

  @ApiProperty({ example: 1, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    availableQuantity: number;

  @ApiProperty({ example: '123456789' })
  @IsOptional()
  @IsString()
    node?: string;

  @ApiProperty({ example: 1, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    orderId: number;
}
