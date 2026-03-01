import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, Min,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class SendPrescriptionDto {
  @IsNotEmpty()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: true,
    type: [Number],
  })
    ids?: number[];

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({
    required: false,
    description: 'Cập nhật địa chỉ khách hàng',
    example: true,
  })
    shouldUpdateAddress?: boolean;
}
