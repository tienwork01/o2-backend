import { ApiProperty } from '@nestjs/swagger';
import { PromotionType } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
} from 'class-validator';

export class CreateDraftPromotionDto {
  @IsEnum(PromotionType)
  @IsNotEmpty()
  @ApiProperty({
    enum: PromotionType,
  })
    promotionType: PromotionType;
}
