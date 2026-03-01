import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { ReviewType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsString,
  ValidateNested,
  IsEnum,
} from 'class-validator';

export class CreateReviewDto {
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    branchId: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    refId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: true,
  })
    refName: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    refCategoryId: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.RATING.min)
  @Max(ValidateConst.RATING.max)
  @ApiProperty({
    required: true,
    type: Number,
  })
    rating: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
    note: string;

  @IsNotEmpty()
  @IsOptional()
  @IsEnum(ReviewType)
  @ApiProperty({
    required: true,
  })
    type: ReviewType;
}

export class CreateReviewsDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    visitId: number;

  @ValidateNested({ each: true })
  @Type(() => CreateReviewDto)
  @ApiProperty({ type: [CreateReviewDto] })
    reviews: CreateReviewDto[];
}
