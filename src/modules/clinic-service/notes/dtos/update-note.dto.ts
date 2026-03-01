import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional, IsString, Min,
} from 'class-validator';

export class UpdateNoteDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    example: 1, required: true, isArray: true, type: [Number],
  })
    receivedTitleIds?: number[];

  @IsOptional()
  @IsString()
  @ApiProperty({ example: 'Khách thích làm nhẹ tay, không được nặn mụn', required: true })
    note?: string;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({ required: true })
    isResolved?: boolean;
}

export type UpdateNoteParams = {
  receivedTitleIds?: number[];
  note?: string;
  isResolved?: boolean;
};
