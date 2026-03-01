import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNumber,
  Min,
} from 'class-validator';

export class CheckCustomerFollowDto {
  @IsArray()
  @IsNumber({}, { each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: true,
    description: 'Mảng id khách hàng',
  })
    customerIds: number[];
}

export type CheckCustomerFollowParams = {
  customerIds: number[];
};
