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
import { CreateZoneTransferItemDto, CreateZoneTransferItemParams } from '../../zone-transfer-item/dto/create-zone-transfer-item.dto';

export class CreateZoneTransferDto {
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

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    warehouseId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    exportedZoneId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    importedZoneId: number;

  @IsOptional()
  @IsString()
  @MaxLength(ValidateConst.DESCRIPTION.maxLength)
  @ApiProperty({
    required: false,
  })
    note?: string;

  @Type(() => CreateZoneTransferItemDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateZoneTransferItemDto] })
    items: CreateZoneTransferItemDto[];
}

export type CreateZoneTransferParams = {
  code?: string;
  warehouseId: number;
  exportedZoneId: number;
  importedZoneId: number;
  note?: string;
  items: CreateZoneTransferItemParams[];
};
