import { ValidateConst } from '@n-constants';
import { IsAlphaNumericString, TransformRemark } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty, IsOptional,
  IsString,
  Length,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateImportRequestItemDto, CreateImportRequestItemParams } from '../../import-request-items/dto/create-import-request-item.dto';

export class CreateImportRequestDto {
  @IsOptional()
  @IsString()
  @TransformRemark()
  @IsAlphaNumericString()
  @Length(
    ValidateConst.CODE.minLength,
    ValidateConst.CODE.maxLength,
  )
  @ApiProperty({
    required: false,
  })
    code?: string;

  @IsOptional()
  @IsString()
  @TransformRemark()
  @IsAlphaNumericString()
  @MaxLength(ValidateConst.CODE.maxLength)
  @ApiProperty({
    required: false,
  })
    referenceCode?: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    typeId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    warehouseId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
    note?: string;

  @Type(() => CreateImportRequestItemDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateImportRequestItemDto] })
    items: CreateImportRequestItemDto[];
}

export type CreateImportRequestParams = {
  code?: string;
  referenceCode?: string;
  typeId: number;
  warehouseId: number;
  note?: string;
  items: CreateImportRequestItemParams[];
};
