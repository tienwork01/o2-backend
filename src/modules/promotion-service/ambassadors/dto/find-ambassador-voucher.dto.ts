import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { FindPromotionsForOrderDto } from '@n-modules/promotion-service/promotions/dtos/find-promotions-in-create-order.dto';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class FindAmbassadorVoucherDto extends FindPromotionsForOrderDto {
  @ApiProperty({ required: true, isArray: true, type: Number })
  @IsNotEmpty()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
    promotionIds: number[];

  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.toUpperCase())
  @ApiProperty({
    description: 'The code of the ambassador voucher',
  })
    code: string;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    description: 'The id of the order',
  })
    orderId?: number;
}
