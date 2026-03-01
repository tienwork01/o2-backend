import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export namespace Controller {
  export class GetProductCategoriesParams {
    @ApiProperty({ required: false, example: 1 })
    @IsOptional()
    @IsNumber()
    @Type(() => Number)
      parentId: number | null;

    @ApiProperty({ required: false, example: true })
    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
      isActive: boolean;
  }

  export class CreateProductCategoryBody {
    @IsString()
    @MinLength(1)
    @ApiProperty({ example: 'Quần' })
    @Transform(({ value }: { value:string }) => value?.trim())
      name: string;

    @IsNumber()
    @IsOptional()
    @ApiProperty({ example: 'Thời trang' })
      parentId: number | null;

    @IsBoolean()
    @IsNotEmpty()
    @ApiProperty({ example: true })
      isActive: boolean;
  }

  export class UpdateProductCategoryBody {
    @IsOptional()
    @IsString()
    @MinLength(1)
    @Transform(({ value }: { value:string }) => value?.trim())
    @ApiProperty({ example: 'Đồ dùng' })
      name?: string;

    @IsOptional()
    @IsNumber()
    @ApiProperty({ example: 2 })
      parentId?: number;

    @IsOptional()
    @IsBoolean()
    @ApiProperty({ example: false })
      isActive?: boolean;
  }

  export class ProductCategory {
    @ApiProperty({ example: 1 })
      id: number;

    @ApiProperty({ example: 1 })
      parentId: number | null;

    @ApiProperty({ example: 'Thời trang', minLength: 1, maxLength: 255 })
      name: string;

    @ApiProperty({ example: true })
      isActive: boolean;

    @ApiProperty({ required: false, example: false })
      isLeaf?: boolean | number;

    @ApiProperty({ example: '2021-09-10T07:00:00.000Z' })
      createdAt: Date;

    @ApiProperty({ example: '2021-09-10T07:00:00.000Z' })
      updatedAt: Date;
  }
}
