import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
} from 'class-validator';

export class CheckAppointmentDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    datetime?: string;

  @IsNotEmpty()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    branchId?: number;
}

export type CheckAppointmentParams = {
  datetime?: string;
  branchId?: number;
};
