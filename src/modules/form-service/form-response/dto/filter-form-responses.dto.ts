import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { FormType } from '@prisma/client';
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
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
  })
    referenceCode: string;

  @IsNotEmpty()
  @IsEnum(FormType)
  @ApiProperty({
    required: true,
    enum: FormType,
  })
    formType: FormType;
}

export class FilterFormResponseParams {
  referenceCode: string;

  formType?: FormType;

  name?: string;
}

export class CreateDefaultFormDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
  })
    referenceCode: string;

  @IsNotEmpty()
  @IsEnum(FormType)
  @ApiProperty({
    required: true,
    enum: FormType,
  })
    formType: FormType;
}

export class FilterLatestFormResponseDto {
  @IsNotEmpty()
  @IsEnum(FormType)
  @ApiProperty({
    required: true,
    enum: FormType,
  })
    formType: FormType;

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
  formType: FormType;

  customerId: number;

  currentVisitId: number;
}
