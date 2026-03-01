import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsNumber, IsString, Min,
} from 'class-validator';

export class CreateVipConsultationDto {
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 80, required: false })
    customerId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ example: 'VIP1', required: true })
    typeCode: string;
}

export type CreateVipConsultationParams = {
  customerId: number;
  typeCode: string;
};
