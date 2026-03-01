import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber } from 'class-validator';

export class CreatePrescriptionProductDto {
  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    productId: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsNumber()
    branchId: number;
}
