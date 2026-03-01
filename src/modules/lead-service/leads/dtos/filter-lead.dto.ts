import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';

import { SortOrder } from '@n-constants';
import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils/common.util';
import { CampaignChannel } from '@prisma/client';

export class FilterLeadDto extends PaginationParamsDto {
  @IsOptional()
  @IsEnum(['NEW', 'OLD'])
  @ApiProperty({
    required: false,
    enum: ['NEW', 'OLD'],
  })
  category?: 'NEW' | 'OLD';

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  // @Min(ValidateConst.OBJECT_ID.min, { each: true }) // Allow 0 for null typeId filter
  @ApiProperty({
    required: false,
    // example: ['0', '1', '2'], // 0 represents null typeId
  })
  typeIds?: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  // @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
  statusIds?: number[];

  @IsOptional()
  @TransformToAnyArray()
  @IsArray()
  @IsEnum(CampaignChannel, { each: true })
  @ApiProperty({ required: false, enum: CampaignChannel, isArray: true })
  channels?: CampaignChannel[];

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo số điện thoại hoặc tên',
    // example: '0399344239',
  })
  search?: string;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
  (Array.isArray(value)
    ? value.map((item: any) => Number(item))
    : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
  staffAssignmentIds?: number[];

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
  (Array.isArray(value)
    ? value.map((item: any) => Number(item))
    : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
  creatorIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '2024-11-26',
  })
  fromFollowUpAt?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '2024-11-26',
  })
  toFollowUpAt?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '2024-11-26',
  })
  fromCreatedAt?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '2024-11-26',
  })
  toCreatedAt?: Date;

  @IsOptional()
  @IsIn(['createdAt', 'followUpAt', 'type', 'category', 'acneLevel'])
  @ApiProperty({
    required: false,
  })
  sortBy?: string;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
    enum: SortOrder,
  })
  sortDirection?: string;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({
    required: false,
  })
  byMe?: boolean;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
  (Array.isArray(value)
    ? value.map((item: any) => Number(item))
    : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
  acneLevelIds?: number[];

  @IsOptional()
  @TransformToAnyArray()
  @IsArray()
  @Transform(({ value }) => (Array.isArray(value)
    ? value.map((v) => Number(v))
    : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
  readinessStageIds?: number[];

  @IsOptional()
  @TransformToAnyArray()
  @IsArray()
  @IsIn(['ZALO', 'FACEBOOK'], { each: true })
  @ApiProperty({ required: false, enum: ['ZALO', 'FACEBOOK'], isArray: true })
  careChannels?: ('ZALO' | 'FACEBOOK')[];

  constructor() {
    super();
    this.byMe = false;
  }
}
