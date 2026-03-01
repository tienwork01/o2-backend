import { IsInt, IsOptional, Min } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants';

export class UpdateCustomerAttritionReasonDto {
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    description: 'Lý do rời bỏ',
  })
    reasonId: number;
}
