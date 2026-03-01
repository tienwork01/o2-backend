import {
  IsInt, IsNotEmpty, IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CheckCustomerExistDto {
  @IsInt()
  @IsNotEmpty()
  @ApiProperty({ example: 1 })
    platformId: number;

  @IsString()
  @Transform(({ value }) => value?.trim())
  @IsNotEmpty()
  @ApiProperty({ example: '0123456789' })
    phone: string;
}
