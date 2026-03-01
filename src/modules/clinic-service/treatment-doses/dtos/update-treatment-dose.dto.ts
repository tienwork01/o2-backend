import { ApiProperty, OmitType } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { CreateTreatmentDoseDto } from './create-treatment-dose.dto';

export class UpdateTreatmentDoseDto extends OmitType(CreateTreatmentDoseDto, ['customerId', 'startDate'] as const) {
  @ApiProperty({
    required: true,
    description: 'Lý do thay đổi',
  })
  @IsNotEmpty()
  @IsString()
    reason: string;
}

export type UpdateTreatmentDoseParams = Omit<CreateTreatmentDoseDto, 'customerId' | 'startDate'> & {
  reason: string;
};
