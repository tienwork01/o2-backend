import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CampaignChannel } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateCampaignDto {
  @IsNotEmpty()
  @IsString()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Chiến dịch 1', required: true })
  name: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'CODE123', required: false })
  code?: string;

  @IsNotEmpty()
  @IsEnum(CampaignChannel)
  @ApiProperty({ example: CampaignChannel.FACEBOOK, required: true, enum: CampaignChannel })
  channel: CampaignChannel;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ example: true, required: true })
  isActive: boolean;
}

export class UpdateCampaignDto extends PartialType(CreateCampaignDto) { }
