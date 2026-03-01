import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { FileType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray, IsNumber, IsOptional, IsString, Min, ValidateNested,
} from 'class-validator';

class InfoFileDto {
  @ApiProperty({ type: 'string' })
  @IsString()
    url: string;

  @ApiProperty({ enum: FileType, required: false })
  @IsOptional()
  @IsString()
    type?: FileType;

  @ApiProperty({ type: 'number', required: false })
  @IsOptional()
  @IsNumber()
    size?: number;

  @ApiProperty({ type: 'string', required: false })
  @IsOptional()
  @IsString()
    name?: string;
}

export class CreateMessageDto {
  @ApiProperty({ required: true })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    complaintId: number;

  @ApiProperty({ example: 'message' })
  @IsOptional()
  @IsString()
    message?: string;

  @ApiProperty({
    type: [InfoFileDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InfoFileDto)
    files?: InfoFileDto[];
}

type InfoFile = {
  url: string;
  type?: FileType;
  size?: number;
  name?: string;
};

export type CreateMessageParams = {
  complaintId: number;
  message?: string;
  files?: InfoFile[];
};
