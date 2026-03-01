import { ApiProperty } from '@nestjs/swagger';
import { ReportMetabaseType } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class UpdateMetabaseDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
  })
    name: string;

  @IsNotEmpty()
  @IsEnum(ReportMetabaseType)
  @ApiProperty({
    required: true,
    enum: ReportMetabaseType,
  })
    type: ReportMetabaseType;
}
