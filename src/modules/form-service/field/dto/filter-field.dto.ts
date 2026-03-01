import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class FilterFieldDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    description: 'The label of the field',
    example: 'Giai đoạn',
  })
    label: string;
}
