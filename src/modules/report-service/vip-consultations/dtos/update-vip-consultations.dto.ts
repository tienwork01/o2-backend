import { PartialType } from '@nestjs/swagger';
import { CreateVipConsultationDto, type CreateVipConsultationParams } from './create-vip-consultations.dto';

export class UpdateVipConsultationDto extends PartialType(CreateVipConsultationDto) { }

export type UpdateVipConsultationParams = Partial<Omit<CreateVipConsultationParams, 'customerId'>>;
