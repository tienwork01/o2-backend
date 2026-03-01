import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsString, MinLength, IsNumber,
} from 'class-validator';

export class LoginDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 1 })
    platformId: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '0123456789' })
    phone: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @ApiProperty({ example: '123456' })
    password: string;
}
