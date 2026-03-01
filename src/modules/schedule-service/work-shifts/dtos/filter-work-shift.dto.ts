import { IsArray, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class FilterWorkScheduleDto {
  @ApiProperty({
    example: ['true', 'false'],
    description: 'Filter by isActive. Accepts true or false as strings.',
    required: false,
    type: [Boolean],
  })
  @IsArray()
  @IsOptional()
  @Transform(({ value }) => {
    if (!Array.isArray(value)) {
      return [value === 'true'];
    }
    return value.map((item) => {
      if (item === 'true') {
        return true;
      }
      if (item === 'false') {
        return false;
      }
      return item;
    });
  })
    isActive?: boolean[];
}
