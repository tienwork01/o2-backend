import { ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  Min,
} from 'class-validator';

export class FilterLeadNoteDto extends PaginationParamsDto {
  @IsNotEmpty()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
  })
    leadId: number;
}
