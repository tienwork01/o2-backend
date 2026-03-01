import {
  IsArray, IsEnum, IsOptional, IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { PaginationParamsDto } from '@n-dtos';
import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { parseToISODate } from '@n-utils/common.util';
import { NotificationChannel } from '@prisma/client';

export class FilterNotificationTemplateDto extends PaginationParamsDto {
  @ApiProperty({
    example: ['true', 'false'],
    description: 'Filter by isActive. Accepts true or false as strings.',
    required: false,
    type: [Boolean],
  })
  @IsArray()
  @IsOptional()
  @TransformToBoolean({ each: true })
    isActive?: boolean[];

  @ApiProperty({ required: false, description: 'Search by message' })
  @IsOptional()
  @IsString()
    search?: string;

  @ApiProperty({
    example: ['SMS', 'EMAIL', 'MOBILE', 'ZALO'],
    description: 'Filter by channel',
    required: false,
    enum: NotificationChannel,
    isArray: true,
  })
  @IsArray()
  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(NotificationChannel, { each: true })
    channel?: NotificationChannel[];

  @ApiProperty({
    required: false,
    type: [Number],
    description: 'Filter by creator ids',
  })
  @IsOptional()
  @IsArray()
  @TransformToArrayOfNumbers()
    creatorIds?: number[];

  @ApiProperty({
    required: false,
    description: 'Filter from created date',
    example: '2024-11-26',
  })
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
    fromCreatedAt?: Date;

  @ApiProperty({
    required: false,
    description: 'Filter to created date',
    example: '2024-11-26',
  })
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
    toCreatedAt?: Date;
}
