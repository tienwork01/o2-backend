import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsNumber, IsOptional } from 'class-validator';

export class FilterUserDto {
  @ApiProperty({
    required: false,
    example: [1, 2, 3],
    type: [Number],
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    if (!Array.isArray(value)) {
      return [Number(value)];
    }
    return value.map(Number);
  })
    categoryIds: number[];

  @ApiProperty({
    example: ['true', 'false'],
    description: 'Filter by isActive. Accepts true or false as strings.',
    required: false,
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

  @ApiProperty({
    required: false,
    example: [1, 2, 3],
    type: [Number],
  })
  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  @Transform(({ value }) => {
    if (!Array.isArray(value)) {
      return [Number(value)];
    }
    return value.map(Number);
  })
    roleIds?: number[];

  @ApiProperty({
    required: false,
    example: 1,
    type: Number,
  })
  @Transform(({ value }) => Number(value))
  @IsOptional()
  @IsNumber()
    parentCategoryId?: number;

  @ApiProperty({
    required: false,
    example: true,
    type: Boolean,
    description: 'Filter by pharmacist staff (Dược sĩ tư vấn)',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
    isPharmacist?: boolean;
}
