import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { CallStatus, CallType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional, IsString,
  Min,
} from 'class-validator';
import { parseToISODate } from '@n-utils';

export class FilterCallLogDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search?: string;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({ required: false, isArray: true, type: Number })
    receiverIds?: number[];

  @IsOptional()
  @IsEnum(CallStatus)
  @ApiProperty({ required: false, enum: CallStatus })
    status?: CallStatus;

  @IsOptional()
  @IsEnum(CallType)
  @ApiProperty({
    required: false,
    enum: CallType,
  })
    type?: CallType;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Thời gian gọi',
  })
    start?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Thời gian gọi',
  })
    end?: Date;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
    description: 'Khách hàng',
  })
    customerId?: number;
}

export type FilterCallLogParams = {
  search?: string;
  page?: number;
  pageSize?: number;
  status?: CallStatus;
  type?: CallType;
  receiverIds?: number[];
  start?: Date;
  end?: Date;
  customerId?: number;
};
