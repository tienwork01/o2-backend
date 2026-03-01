import { IsArray, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationParamsDto } from '@n-dtos';
import { TransformToBoolean } from '@n-decorators';

export class FilterProductServiceSettingDto extends PaginationParamsDto {
  @ApiProperty({
    example: ['true', 'false'],
    description: 'Filter by isActive. Accepts true or false as strings.',
    required: false,
    type: [Boolean],
  })
  @IsArray()
  @IsOptional()
  @TransformToBoolean({ each: true })

    isActive?: boolean[];

  @ApiProperty({ required: false, description: 'Search by name' })
  @IsOptional()
  @IsString()
    search?: string;

  @ApiProperty({
    example: ['true', 'false'],
    description: 'Filter by isMobileAppEnabled. Accepts true or false as strings.',
    required: false,
    type: [Boolean],
  })
  @IsArray()
  @IsOptional()
  @TransformToBoolean({ each: true })
    isMobileAppEnabled?: boolean[];
}
