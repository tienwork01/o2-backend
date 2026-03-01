import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray, IsBoolean, IsInt, IsOptional, Min,
} from 'class-validator';

export class CreateProductServiceSettingDto {
  @IsInt()
  @ApiProperty()
  @Min(ValidateConst.OBJECT_ID.min, { each: true })

    productServiceId: number;

  @ApiProperty({
    required: false,
    example: [1, 2, 3],
    type: [Number],
  })
  @IsArray()
  @TransformToArrayOfNumbers()

    requiredTitleIds: number[];

  @IsBoolean()
  @ApiProperty()
    isActive: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ required: false, default: false })
    isMobileAppEnabled?: boolean;
}
