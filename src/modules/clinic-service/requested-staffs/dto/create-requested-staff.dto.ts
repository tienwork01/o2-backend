import {
  IsInt, IsNotEmpty, IsString, Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRequestedStaffDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    staffId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    staffName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    staffPhone: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    staffTitleId: number;
}

export class CreateRequestedStaffParams {
  staffId: number;

  staffName: string;

  staffPhone: string;

  staffTitleId: number;
}
