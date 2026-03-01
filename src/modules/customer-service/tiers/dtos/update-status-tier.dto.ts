import { PickType } from '@nestjs/swagger';
import { CreateTierDto } from './create-tier.dto';

export class UpdateStatusTierDto extends PickType(CreateTierDto, ['isActive'] as const) {}
