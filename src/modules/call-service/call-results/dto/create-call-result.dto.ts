import { ApiProperty } from '@nestjs/swagger';
import { CallType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString,
} from 'class-validator';

export class CreateCallResultDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Trung tam 5F' })
    name: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '#ffffff' })
    color: string;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive: boolean;

  @IsOptional()
  @IsEnum(CallType)
  @ApiProperty({ required: true, enum: CallType })
    type?: CallType;
}

export type CreateCallResultParams = {
  name: string;
  color: string;
  isActive: boolean;
  type?: CallType;
};
