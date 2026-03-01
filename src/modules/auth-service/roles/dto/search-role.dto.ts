import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class SearchRoleDto {
  @ApiProperty({
    example: 'Admin',
    required: false,
  })
  @IsString()
  @IsOptional()
    search: string;
}
