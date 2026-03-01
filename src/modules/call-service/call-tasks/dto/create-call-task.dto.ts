import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { CallTaskStatus, CallTaskType, CreatorType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt, IsNotEmpty,
  IsOptional,
  IsString, Min,
} from 'class-validator';
import { parseToISODate } from '@n-utils';

export class CreateCallTaskDto {
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    customerId?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    customerName?: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    customerPhone: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    branchId?: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    picId?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    picName?: string;

  @IsOptional()
  @IsEnum(CallTaskType)
  @ApiProperty({ required: true, enum: CallTaskType })
    type?: CallTaskType;

  @IsOptional()
  @ApiProperty({ required: false })
  @Transform(({ value }) => (value ? parseToISODate(value) : null))
    deadline?: Date;

  @IsOptional()
  @IsEnum(CallTaskStatus)
  @ApiProperty({ required: false, enum: CallTaskStatus })
    status?: CallTaskStatus;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    note?: string;
}

export class ImportPicDto extends CreateCallTaskDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    callId: number;
}

export type CreateCallTaskParams = {
  platformId: number;
  customerId?: number;
  customerName?: string;
  customerPhone: string;
  branchId?: number;
  picId?: number;
  picName?: string;
  type?: CallTaskType;
  deadline?: Date;
  creatorId: number;
  creatorName: string;
  creatorType: CreatorType;
  status?: CallTaskStatus;
};

export type ImportCallTaskParams = {
  customerId?: number;
  customerName?: string;
  customerPhone: string;
  branchId?: number;
  picId?: number;
  picName?: string;
  type?: CallTaskType;
  deadline?: Date;
  status?: CallTaskStatus;
};

export type ImportPicParams = {
  callId: number;
  customerId?: number;
  customerName?: string;
  customerPhone: string;
  branchId?: number;
  picId?: number;
  picName?: string;
  type?: CallTaskType;
  deadline?: Date;
};

export type ImportCallTaskResponse = {
  callId?: number;
  customerId?: number;
  customerName?: string;
  customerPhone: string;
  branchId?: number;
  picId?: number;
  picName?: string;
  type?: CallTaskType;
  deadline?: Date;
  errorMessage?: string;
  [key: string]: any;
};
