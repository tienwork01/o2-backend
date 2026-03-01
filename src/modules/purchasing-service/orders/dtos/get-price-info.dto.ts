import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty, IsNumber, IsString,
  Length,
  Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { IsAlphaNumericString, TransformRemark } from '@n-decorators';

export class GetPriceInfoDto {
  @IsNotEmpty()
  @IsString()
  @TransformRemark()
  @IsAlphaNumericString()
  @Length(
    ValidateConst.OLD_CODE.minLength,
    ValidateConst.CODE.maxLength,
  )
  @ApiProperty({ required: true })
    sku: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    supplierId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    quantity: number;

  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({ required: true })
    priceWithVat: number;
}
