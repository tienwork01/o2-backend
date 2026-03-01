import { TransformToAnyArray } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { ServiceUsage } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum, IsNumber, IsOptional, IsIn,
} from 'class-validator';

export class FilterServiceUsageDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    visitId: number;

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(ServiceUsage, { each: true })
  @ApiProperty({
    required: false,
    enum: ServiceUsage,
  })
    statuses?: ServiceUsage[];

  @IsIn(['combo', 'single'], { message: 'Type invalid' })
  @IsOptional()
  @ApiProperty({
    example: 'combo',
    required: false,
  })
    type?: 'combo' | 'single';
}

export class FilterServiceUsageParams {
  visitId: number;

  statuses?: ServiceUsage[];

  type?: 'combo' | 'single';
}
