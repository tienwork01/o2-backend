import { IsInt, IsNotEmpty, Min } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants';

export class UpdateCustomerAttritionBasisDto {
  @IsInt()
  @IsNotEmpty()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    description: 'Cơ sở xác định lý do rời bỏ',
  })
    basisId: number;
}
