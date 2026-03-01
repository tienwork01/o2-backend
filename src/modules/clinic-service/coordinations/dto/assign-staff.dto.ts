import {
  IsInt, IsNotEmpty, IsString, Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';

export class AssignStaffDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    servedStaffId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true, example: 'Admin' })
    servedStaffName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    servedStaffPhone: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    servedStaffTitleId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    visitId: number;
}

export class AssignStaffParams {
  servedStaffId: number;

  servedStaffName: string;

  servedStaffPhone: string;

  servedStaffTitleId: number;

  visitId: number;
}
