import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsNumber, IsString, Min,
} from 'class-validator';

export class CreateImportantNoteDto {
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 80, required: false })
    customerId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ example: 'Khách thích làm nhẹ tay, không được nặn mụn', required: true })
    note: string;
}

export type CreateImportantNoteParams = {
  customerId: number;
  note: string;
};
