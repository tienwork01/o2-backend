import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateBannerImage {
  @ApiProperty({ example: 'https://www.example.com/image.jpg' })
  @IsNotEmpty()
  @IsString()
    imageUrl: string;

  @ApiProperty({ example: 'https://www.example.com/link.html' })
  @IsOptional()
  @IsString()
    linkUrl: string;
}
