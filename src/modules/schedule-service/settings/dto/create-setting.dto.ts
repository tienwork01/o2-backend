import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, Min } from 'class-validator';

export class CreateSettingDto {
  @IsInt()
  @ApiProperty()
  @Min(ValidateConst.OBJECT_ID.min)
    titleId: number;

  @IsInt()
  @ApiProperty()
  @Min(ValidateConst.VALUE.min)
    maxNumberOfCustomers: number;

  @IsInt()
  @ApiProperty()
  @Min(ValidateConst.VALUE.min)
    shiftsCount: number;

  @IsBoolean()
  @ApiProperty()
    isActive: boolean;
}
