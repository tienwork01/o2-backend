import { ValidateConst } from '@n-constants';
import { TransformToBoolean } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, IsNotEmpty, IsString, Min,
} from 'class-validator';

export class UpdateQueueStaffDto {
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

export class UpdateIsReceivingQueueStaffDto {
  @IsNotEmpty()
  @TransformToBoolean()
  @ApiProperty({ required: true })
    isReceiving: boolean;

  @IsNotEmpty()
  @ApiProperty({ required: true })
  @IsInt()
    branchId: number;
}

export class UpdateQueueStaffParams {
  staffId: number;

  staffName: string;

  staffPhone: string;

  staffTitleId: number;
}
export class UpdateIsReceivingQueueStaffParams {
  isReceiving: boolean;

  branchId: number;
}

export class UpdateIsWorkingQueueStaffDto {
  @IsNotEmpty()
  @TransformToBoolean()
  @ApiProperty({ required: true })
    isWorking: boolean;

  @IsNotEmpty()
  @ApiProperty({ required: true })
  @IsInt()
    branchId: number;
}

export class UpdateIsWorkingQueueStaffParams {
  isWorking: boolean;

  branchId: number;
}
