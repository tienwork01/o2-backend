import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray, IsInt, IsNotEmpty, Min,
} from 'class-validator';

export class CreatorInfo {
  creatorId: number;

  creatorName: string;

  creatorPhone: string;

  creatorTitleIds: number[];
}

export class CreatorInfoDto {
  @IsNotEmpty()
  @ApiProperty({
    required: true,
    description: 'ID người tạo',
    example: 1,
  })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    creatorId: number;

  @IsNotEmpty()
  @ApiProperty({
    required: true,
    description: 'Tên người tạo',
    example: 'Nguyễn Văn A',
  })
    creatorName: string;

  @IsNotEmpty()
  @ApiProperty({
    required: true,
    description: 'Số điện thoại người tạo',
    example: '0987654321',
  })
    creatorPhone: string;

  @IsNotEmpty()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: true,
    isArray: true,
    type: Number,
    description: 'Chức danh người tạo',
  })
    creatorTitleIds: number[];
}
