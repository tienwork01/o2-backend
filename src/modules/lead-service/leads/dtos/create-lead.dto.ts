/* eslint-disable @typescript-eslint/indent */
import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { CampaignChannel } from '@prisma/client';
import {
  IsEnum,
  IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min,
} from 'class-validator';

export class CreateLeadDto {
  @ApiProperty({ example: 123 })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  index?: number;

  @ApiProperty({ example: 123 })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  customerId?: number;

  @ApiProperty({ example: 'John Doe' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ example: '0987654321' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
  contactChannelId: number;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsString()
  contactChannelName: string;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
  companySourceId: number;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsString()
  companySourceName: string;

  @IsEnum(CampaignChannel)
  @IsNotEmpty()
  @ApiProperty({
    example: 'ZALO',
    enum: CampaignChannel,
  })
  channel: CampaignChannel;

  @ApiProperty({ example: 123 })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  campaignId?: number;

  @ApiProperty({ example: 'https://www.facebook.com/johndoe' })
  @IsOptional()
  @IsString()
  facebook?: string;

  @ApiProperty({ example: 'johndoe' })
  @IsOptional()
  @IsString()
  zalo?: string;

  @ApiProperty({ example: 123 })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  staffAssignmentId?: number;

  @ApiProperty({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  staffAssignmentName?: string;

  @ApiProperty({ example: 123 })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  creatorId?: number;

  @ApiProperty({ example: 'johndoe' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiProperty({
    required: false,
    example: 200,
  })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  leadCategoryId?: number;

  @ApiProperty({
    required: false,
    example: 210,
  })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  sourcePageId?: number;

  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
    example: [3101, 3102],
  })
  @IsOptional()
  @IsInt({ each: true })
  issueOfInterestIds?: number[];
}
