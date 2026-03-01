import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateVisitComplainStatusDto {
  @IsBoolean()
  @ApiProperty({ required: true })
    complainStatus: boolean;
}

export class UpdateVisitComplainStatusParam {
  complainStatus: boolean;
}
