import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, IsNotEmpty, IsString, Min,
} from 'class-validator';

export class CreateLeadNoteDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 1, required: true })
    leadId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ example: 'Khách thích làm nhẹ tay, không được nặn mụn', required: true })
    note: string;
}
