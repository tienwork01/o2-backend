import { TransformToBoolean } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class UpdateServiceUsageDto {
  @IsNotEmpty()
  @TransformToBoolean()
  @ApiProperty({
    required: true,
  })
    isApproved?: boolean;
}
