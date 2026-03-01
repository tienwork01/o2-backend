import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { CallStatus } from '@prisma/client';
import {
  IsEnum, IsInt,
  IsOptional, IsString,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { parseToISODate } from '../../../../utils';

export class UpdateCallLogDto {
  @IsOptional()
  @IsEnum(CallStatus)
  @ApiProperty({ required: false, enum: CallStatus })
    status?: CallStatus;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    note?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    referenceId?: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    resultId?: number;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm ngày:',
  })
    deadline?: Date;

  @IsOptional()
  @IsInt()
  @ApiProperty({ required: false })
    callerId?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    callerName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    callerPhone?: string;
}

export type UpdateCallLogParams = {
  status?: CallStatus;
  note?: string;
  referenceId?: string;
  resultId?: number;
  deadline?: Date;
  callerId?: number;
  callerName?: string;
  callerPhone?: string;
};
