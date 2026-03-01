import { IsInt, Min } from 'class-validator';
import { ValidateConst } from '@n-constants/validation.constant';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class FilterSlotSettingsDto {
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    branchId: number;
}
