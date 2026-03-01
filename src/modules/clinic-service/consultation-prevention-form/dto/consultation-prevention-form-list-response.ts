import { ApiProperty } from '@nestjs/swagger';

export class ConsultationPreventionFormListResponse {
  @ApiProperty()
  name: string;

  @ApiProperty()
  url: string;

  @ApiProperty({ type: [String] })
  result: string[];
}

