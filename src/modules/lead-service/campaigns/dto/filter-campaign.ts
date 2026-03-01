import { TransformToAnyArray } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { CampaignChannel } from '@prisma/client';
import {
  IsArray, IsEnum, IsOptional, IsString,
} from 'class-validator';

export class FilterCampaignDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search: string;

  @IsOptional()
  @TransformToAnyArray()
  @IsArray()
  @IsEnum(CampaignChannel, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    enum: CampaignChannel,
  })
    channels?: CampaignChannel[];
}
