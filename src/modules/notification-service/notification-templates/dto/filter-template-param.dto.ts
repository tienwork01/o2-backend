import {
  IsArray, IsInt, IsOptional, IsString, Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PaginationParamsDto } from '@n-dtos';
import { TransformToBoolean } from '@n-decorators';
import { ValidateConst } from '@n-constants';

export class FilterTemplateParamDto extends PaginationParamsDto {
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

  @ApiProperty({ required: false, description: 'Search by internalKey or externalKey' })
  @IsOptional()
  @IsString()
    search?: string;

  @ApiProperty({
    required: false,
    description: 'Filter by template ID. If provided, only returns params for this specific template',
    example: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @Type(() => Number)
    templateId?: number;
}
