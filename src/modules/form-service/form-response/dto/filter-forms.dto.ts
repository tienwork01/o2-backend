import { ApiProperty } from '@nestjs/swagger';
import { FormType } from '@prisma/client';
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
  @IsEnum(FormType, { each: true })
  @ApiProperty({
    required: false,
    enum: FormType,
    isArray: true,
  })
    formType?: FormType[];
}
