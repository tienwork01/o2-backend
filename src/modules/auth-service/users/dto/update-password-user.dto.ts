import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsString,
} from 'class-validator';

export class UpdatePasswordUserDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '123456' })
    newPassword: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '123456' })
    oldPassword: string;
}
