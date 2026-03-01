import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty, IsNumber, IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { IsAlphaNumericString, TransformRemark } from '@n-decorators';

export class ProductInfoDto {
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
  @IsNumber()
  @Min(0.001)
  @ApiProperty({ required: true })
    quantity: number;
}

export class GetProductInfoDto {
  @ApiProperty({
    type: [ProductInfoDto],
    required: true,
  })
  @ArrayMaxSize(ValidateConst.ARRAY.maxLength)
  @ArrayMinSize(ValidateConst.ARRAY.minLength)
  @ValidateNested({ each: true })
  @Type(() => ProductInfoDto)
  @IsArray()
    data: ProductInfoDto[];
}

export class ProductInfoParms {
  sku: string;

  quantity: number;
}
