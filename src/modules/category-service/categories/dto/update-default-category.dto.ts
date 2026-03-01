import { IsString, IsInt, IsNotEmpty } from 'class-validator';
import { CategoryType } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateDefaultCateDto {
  @IsInt()
  @IsNotEmpty()
  @ApiProperty({ example: 1 })
    id: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'branch' })
    categoryType: CategoryType;
}
