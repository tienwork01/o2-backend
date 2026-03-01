import { TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional, IsString,
} from 'class-validator';

export class FilterDiseasesDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã hoặc tên bệnh',
  })
    search?: string;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: true })
    isActive?: boolean;
}
