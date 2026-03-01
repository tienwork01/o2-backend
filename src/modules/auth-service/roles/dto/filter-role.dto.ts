import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsBoolean, IsNumber, IsOptional,
} from 'class-validator';

export class FilterRoleDto {
  @ApiProperty({
    example: 'true',
    description: 'Filter by isActive. Accepts true or false as strings.',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') {
      return true;
    }
    if (value === 'false') {
      return false;
    }
    return value;
  })
    isActive?: boolean;

  @IsArray()
  @IsOptional()
  @IsNumber({}, { each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    example: ['1', '2'],
    description: 'Filter by permission ids',
    required: false,
  })
    permissionIds?: number[];
}
