import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, IsNotEmpty, IsString, Min,
} from 'class-validator';

export class CreateNoteDto {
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
  visitId: number;
  receivedTitleIds: number[];
  note: string;
};
