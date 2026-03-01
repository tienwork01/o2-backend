import { ApiProperty } from '@nestjs/swagger';
import { ClinicFormType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
} from 'class-validator';

export class FilterFormDto {
  @IsOptional()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => item)
      : [value]))
  @IsEnum(ClinicFormType, { each: true })
  @ApiProperty({
    required: false,
    enum: ClinicFormType,
    isArray: true,
  })
    formType?: ClinicFormType[];
}
