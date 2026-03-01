import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { ClinicFormType } from '@prisma/client';

export class UpdateFieldResponseDto {
  @ApiProperty({ type: String })
  @IsString()
    fieldId: string;

  @IsObject()
  @IsNotEmpty()
  @ApiProperty({ example: { value: 'Chăm sóc da' } })
    metadata: {
    [key: string]: any;
  };
}

export class UpdateClinicFieldResponseDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
    referenceCode?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
    customerId?: string;

  @IsNotEmpty()
  @IsEnum(ClinicFormType)
  @ApiProperty({
    required: true,
    enum: ClinicFormType,
  })
    formType: ClinicFormType;

  @Type(() => UpdateFieldResponseDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [UpdateFieldResponseDto] })
    fields: UpdateFieldResponseDto[];
}
