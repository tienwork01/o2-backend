import { TransformToAnyArray } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { ReportMetabaseType } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
} from 'class-validator';

export class FilterMetabaseDto {
  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(ReportMetabaseType, { each: true })
  @ApiProperty({
    required: false,
    enum: ReportMetabaseType,
    example: ['DASHBOARD', 'CARD'],
  })
    types?: ReportMetabaseType[];
}
