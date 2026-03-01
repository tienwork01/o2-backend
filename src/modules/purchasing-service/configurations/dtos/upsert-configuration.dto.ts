import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray, IsEnum, IsInt, Min, ValidateNested,
} from 'class-validator';
import { PurchasingConfigurationType } from '@prisma/client';
import { Type } from 'class-transformer';
import { ValidateConst } from '@n-constants';

export class UpsertConfigurationDto {
  @ApiProperty({
    enum: PurchasingConfigurationType,
  })
  @IsEnum(PurchasingConfigurationType)
    name: PurchasingConfigurationType;

  @ApiProperty()
  @IsInt()
  @Min(ValidateConst.VALUE.min)
    value: number;
}

export class UpsertConfigurationsDto {
  @ApiProperty({
    type: [UpsertConfigurationDto],
  })
  @IsArray()
  @ValidateNested()
  @Type(() => UpsertConfigurationDto)
    configurations: UpsertConfigurationDto[];
}
