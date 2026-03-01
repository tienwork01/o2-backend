import { PartialType } from '@nestjs/swagger';
import { CreateZoneTransferDto } from './create-zone-transfer.dto';

export class UpdateZoneTransferDto extends PartialType(CreateZoneTransferDto) {}
