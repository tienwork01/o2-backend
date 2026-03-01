import { TransformToAnyArray } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils/common.util';
import { ApiProperty } from '@nestjs/swagger';
import { PromotionStatus, PromotionType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsEnum,
  IsString,
} from 'class-validator';

export class FilterPromotionDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm tên hoặc mã',
  })
    search?: string;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm bắt đầu áp dụng',
    // example: '24-01-2024',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm ngày kết thúc áp dụng',
    // example: '24-01-2024',
  })
    to?: Date;

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(PromotionStatus, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    enum: PromotionStatus,
    // example: ['NEW', 'CANCEL'],
  })
    statuses?: PromotionStatus[];

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(PromotionType, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    enum: PromotionType,
    // example: ['NEW', 'CANCEL'],
  })
    types?: PromotionType[];
}

export type FilterPromotionParams = {
  search?: string;
  from?: Date;
  to?: Date;
  statuses?: PromotionStatus[];
  types?: PromotionType[];
  page?: number;
  pageSize?: number;
};
