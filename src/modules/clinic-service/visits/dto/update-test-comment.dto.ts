import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateTestCommentDto {
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false })
    comment: string;
}

export class UpdateTestCommentParam {
  comment: string;
}
