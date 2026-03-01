import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { CategoryType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateCateDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Trung tam 5F' })
    name: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Mô tả ở đây nhé' })
    description?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '343/5F Đ. Tô Hiến Thành, Phường 13, Quận 10, Thành phố Hồ Chí Minh 700000, Vietnam' })
    address?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '#ffffff' })
    color?: string;

  @IsObject()
  @IsOptional()
  @ApiProperty({ example: { name: 'Nguyen Minh Thuan' } })
    metadata?: {
    [key: string]: any;
  };

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive: boolean;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'branch' })
    categoryType: CategoryType;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    productServiceTitleIds?: number[];
}

export type CreateCateParams = {
  name: string;
  description?: string;
  address?: string;
  color?: string;
  metadata?: {
    [key: string]: any;
  };
  isActive: boolean;
  categoryType: CategoryType;
  productServiceTitleIds?: number[];
};
