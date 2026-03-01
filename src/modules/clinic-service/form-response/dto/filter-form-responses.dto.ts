import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { ClinicFormType, FormType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class FilterFormResponseDto {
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

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
    token?: string;
}

export class FilterFormResponseParams {
  referenceCode?: string;

  formType: ClinicFormType;

  customerId?: string;

  name?: string;

  sex?: string;

  token?: string;
}

export class CreateDefaultFormDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
  })
    referenceCode: string;

  @IsNotEmpty()
  @IsEnum(ClinicFormType)
  @ApiProperty({
    required: true,
    enum: ClinicFormType,
  })
    formType: ClinicFormType;
}

export class FilterLatestFormResponseDto {
  @IsNotEmpty()
  @IsEnum(FormType)
  @ApiProperty({
    required: true,
    enum: FormType,
  })
    formType: ClinicFormType;

  @IsNotEmpty()
  @ApiProperty({ type: Number })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    customerId: number;

  @IsOptional()
  @ApiProperty({ type: Number })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    currentVisitId: number;
}

export class FilterLatestFormResponseParams {
  formType: ClinicFormType;

  customerId: number;

  currentVisitId: number;
}
