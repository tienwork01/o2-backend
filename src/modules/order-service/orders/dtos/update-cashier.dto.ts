import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsString, Min,
} from 'class-validator';

export class UpdateCashierDto {
  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    cashierId: number;

  @ApiProperty({ example: 'Cashier 1' })
  @IsNotEmpty()
  @IsString()
    cashierName: string;
}

export type UpdateCashierParams = {
  cashierId: number;
  cashierName: string;
};
