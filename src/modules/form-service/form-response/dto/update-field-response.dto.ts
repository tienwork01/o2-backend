import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt, IsNotEmpty, IsObject, IsOptional, Min, ValidateNested,
} from 'class-validator';

export class UpdateFieldResponseDto {
  @ApiProperty({ type: Number })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    fieldId: number;

  @IsObject()
  @IsNotEmpty()
  @ApiProperty({ example: { value: 'Chăm sóc da' } })
    metadata: {
    [key: string]: any;
  };
}

export class UpdateFieldResponsesDto {
  @IsNotEmpty()
  @ApiProperty({ type: Number })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    formResponseId: number;

  @Type(() => UpdateFieldResponseDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [UpdateFieldResponseDto] })
    fields: UpdateFieldResponseDto[];

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    required: false,
  })
    isUpdateByPharmacist?: boolean;
}
