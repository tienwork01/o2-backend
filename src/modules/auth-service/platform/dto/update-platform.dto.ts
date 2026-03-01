import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional, IsString,
} from 'class-validator';

export class UpdatePlatformDto {
  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'Công ty O2 SKIN' })
    name?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'https://storage.googleapis.com/upload-xdata/xdata-file/avatar/data-crawled/1706092596504-f715eac1-74bd-4662-983f-b8b80a29e70a.png' })
    logoUrl?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'O2 SKIN' })
    brandName?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '1734219833' })
    taxCode?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '343/5F Đ. Tô Hiến Thành, Phường 13, Quận 10, Thành phố Hồ Chí Minh 700000, Vietnam' })
    address?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'o2skin@gmail.com' })
    email?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: '0122345678' })
    phone?: string;
}
