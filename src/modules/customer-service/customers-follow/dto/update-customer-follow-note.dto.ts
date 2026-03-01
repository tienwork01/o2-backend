import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional, IsString,
} from 'class-validator';

export class UpdateCustomerFollowNoteDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
    note?: string;
}

export type UpdateCustomerFollowNoteParams = {
  note?: string;
};
