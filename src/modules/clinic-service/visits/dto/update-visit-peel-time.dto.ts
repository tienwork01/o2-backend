import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class UpdateVisitPeelTimeDto {
  @IsString()
  @ApiProperty({ required: true })
    customerPeelInteractionTime: string;
}

export class UpdateVisitPeelTimeParams {
  customerPeelInteractionTime: string;
}
