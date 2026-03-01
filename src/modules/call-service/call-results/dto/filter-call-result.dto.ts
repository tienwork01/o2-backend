import { TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { CallType } from '@prisma/client';
import {
  IsEnum,
  IsOptional, IsString,
} from 'class-validator';

export class FilterCallResultDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search?: string;

  @IsOptional()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: 1 })
    isActive?: boolean;

  @IsOptional()
  @IsEnum(CallType)
  @ApiProperty({ required: true, enum: CallType })
    type?: CallType;
}

export class FilterCallResultParams {
  page?: number;

  pageSize?: number;

  search?: string;

  isActive?: boolean;

  type?: CallType;
}
