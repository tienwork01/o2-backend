import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { CallType } from '@prisma/client';
import {
  IsEnum,
  IsInt, IsNotEmpty,
  IsOptional,
  IsString, Min,
} from 'class-validator';

export class CreateCallLogDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    taskId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    ipPhone: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @ApiProperty({ required: false })
    receiverId?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    receiverName?: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    receiverPhone: string;

  @IsEnum(CallType)
  @IsNotEmpty()
  @ApiProperty({ required: true, enum: CallType })
    type: CallType;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    referenceId?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    callerPhone?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    callerName?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @ApiProperty({ required: false })
    callerId?: number;
}

export type CreateCallLogParams = {
  taskId: number;
  receiverId?: number;
  receiverName?: string;
  receiverPhone: string;
  deadline?: Date;
  type: CallType;
  referenceId?: string;
  callerPhone?: string;
  callerName?: string;
  callerId?: number;
  ipPhone?: string;
};
