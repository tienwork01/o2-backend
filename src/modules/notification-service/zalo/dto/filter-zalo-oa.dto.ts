import { IsArray, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationParamsDto } from '@n-dtos';
import { TransformToBoolean } from '@n-decorators';

export class FilterZaloOaDto extends PaginationParamsDto {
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

  @ApiProperty({ required: false, description: 'Search by OA name or appId' })
  @IsOptional()
  @IsString()
    search?: string;
}
