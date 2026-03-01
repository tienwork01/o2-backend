import { TransformToBoolean } from '@n-decorators';
import { IsBoolean, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateSupplierStatusDto {
  @IsNotEmpty()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({ required: false })
    isActive?: boolean;
}
