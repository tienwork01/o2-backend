import { ApiProperty } from '@nestjs/swagger';

export class ConsultationPreventionFormListMobileResponse {
  @ApiProperty()
  name: string;

  @ApiProperty()
  url: string;

  @ApiProperty({ type: [String] })
  result: string[];

  @ApiProperty({
    required: false,
    description: 'Preview image URL of the form',
  })
  previewUrl?: string;
}

