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
import { CreateExportRequestItemDto, CreateExportRequestItemParams } from '../../export-request-items/dto/create-export-request-item.dto';

export class CreateExportRequestDto {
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

  @Type(() => CreateExportRequestItemDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateExportRequestItemDto] })
    items: CreateExportRequestItemDto[];
}

export type CreateExportRequestParams = {
  code?: string;
  referenceCode?: string;
  typeId: number;
  warehouseId: number;
  note?: string;
  items: CreateExportRequestItemParams[];
};
