import { IsInt, IsNotEmpty, Min } from 'class-validator';
import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { TransformToBoolean } from '@n-decorators';

export class CreateComboDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    quantity: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    productId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    itemLineId: number;

  @IsNotEmpty()
  @TransformToBoolean()
  @ApiProperty({ required: true, example: true })
    isDefault: boolean;
}

export type CreateComboParams = {
  quantity: number;
  productId: number;
  itemLineId: number;
  isDefault: boolean;
};
