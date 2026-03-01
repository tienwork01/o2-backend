import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { ReportMetabaseType } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  Min,
} from 'class-validator';

export class UpdateMetabasePermissionDto {
  @IsNotEmpty()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: true,
    example: [1, 2],
  })
    roleIds: number[];

  @IsNotEmpty()
  @IsEnum(ReportMetabaseType)
  @ApiProperty({
    required: true,
    example: ReportMetabaseType.DASHBOARD,
    enum: ReportMetabaseType,
  })
    type: ReportMetabaseType;
}
