import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt, IsNotEmpty, IsNumber, IsString, Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class CreateNoteDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    customerId: number;

  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    example: 1, required: true, isArray: true, type: [Number],
  })
    receivedTitleIds: number[];

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ example: 'Khách thích làm nhẹ tay, không được nặn mụn', required: true })
    note: string;
}

export type CreateNoteParams = {
  customerId: number;
  receivedTitleIds: number[];
  note: string;
};
