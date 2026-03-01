import { TransformToAnyArray } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { NotificationChannel, NotificationStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsEnum,
  IsOptional,
} from 'class-validator';

export class FilterNotificationDto extends PaginationParamsDto {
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
  customerIds?: number[];

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
  (Array.isArray(value)
    ? value.map((item: any) => String(item))
    : [String(value)]))
  @ApiProperty({
    required: false,
    type: [String],
  })
  phones?: string[];

  @IsOptional()
  @TransformToAnyArray()
  @IsArray()
  @IsEnum(NotificationStatus, { each: true })
  @ApiProperty({ required: false, enum: NotificationStatus, isArray: true })
  statuses: NotificationStatus[];
}

export class FilterNotificationDtoV2 extends FilterNotificationDto {
  @IsOptional()
  @TransformToAnyArray()
  @IsArray()
  @IsEnum(NotificationChannel, { each: true })
  @ApiProperty({ required: false, enum: NotificationChannel, isArray: true })
  channels?: NotificationChannel[];

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @ApiProperty({ required: false, type: Date })
  startDate?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @ApiProperty({ required: false, type: Date })
  endDate?: Date;

  @IsOptional()
  @ApiProperty({ required: false, type: String, description: 'Search by template name or customer ID' })
  search?: string;
}
