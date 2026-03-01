import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
} from 'class-validator';
import { MobilePlatform } from '@prisma/client';

export class CheckAppVersionDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ example: '1.2.1' })
    version: string;

  @IsNotEmpty()
  @IsEnum(MobilePlatform)
  @ApiProperty({ example: MobilePlatform.IOS, enum: MobilePlatform })
    platform: MobilePlatform;
}
