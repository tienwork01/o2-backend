import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateChecklistDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ example: 'Đánh giá xem nhu cầu của khách hàng có tương thích với dịch vụ mà O2 SKIN cung cấp hay không.', required: true })
    description: string;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ example: true, required: true })
    isActive: boolean;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 1, required: true })
    statusId: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @ApiProperty({ example: 0, required: false })
    sortOrder?: number;
}
