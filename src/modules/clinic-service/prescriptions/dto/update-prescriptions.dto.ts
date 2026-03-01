import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt, IsArray, ValidateNested, Min,
  IsOptional,
  IsBoolean,
} from 'class-validator';
import { CreatePrescriptionItemDto } from './create-prescriptions.dto';
import { TransformToBoolean } from '@n-decorators';

class UpdatePrescriptionItemDto extends CreatePrescriptionItemDto {
  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  @TransformToBoolean()
    isActive?: boolean;
}

export class UpdatePrescriptionByVisitIdDto {
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    branchId?: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    warehouseId?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdatePrescriptionItemDto)
  @ApiProperty({
    type: [UpdatePrescriptionItemDto],
    required: false,
  })
    items?: UpdatePrescriptionItemDto[];
}
