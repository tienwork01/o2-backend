import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateAmbassadorDto {
  @ApiProperty({ example: '0123456789' })
  @Transform(({ value }) => value.trim())
  @IsNotEmpty()
  @IsString()
    phone: string;
}
