import { ValidateConst } from '@n-constants';
import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { CallStatus, CallTaskType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum, IsInt,
  IsOptional, IsString, Min,
} from 'class-validator';

export class FilterCallTaskDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search?: string;

  @IsOptional()
  @TransformToAnyArray()
  @IsArray()
  @IsEnum(CallTaskType, { each: true })
  @ApiProperty({ required: false, enum: CallTaskType, isArray: true })
    types: CallTaskType[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({ required: false, isArray: true, type: Number })
    branchIds: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({ required: false, isArray: true, type: Number })
    resultIds: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({ required: false, isArray: true, type: Number })
    picIds: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Ngày cần gọi',
  })
    start?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Ngày cần gọi',
  })
    end?: Date;

  @IsOptional()
  @IsEnum(CallStatus)
  @ApiProperty({ required: false, enum: CallStatus })
    status?: CallStatus;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Thời gian gọi',
  })
    callTimeStart?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Thời gian gọi',
  })
    callTimeEnd?: Date;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({ required: false })
    byMe?: boolean;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    customerId?: number;
}

export type FilterCallTaskParams = {
  status?: CallStatus;
  search?: string;
  page?: number;
  pageSize?: number;
  types?: CallTaskType[];
  branchIds?: number[];
  resultIds?: number[];
  picIds?: number[];
  start?: Date;
  end?: Date;
  callTimeStart?: Date;
  callTimeEnd?: Date;
  userId?: number;
  customerId?: number;
};
