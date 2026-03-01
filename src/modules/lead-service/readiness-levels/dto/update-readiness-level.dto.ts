import { PartialType } from '@nestjs/swagger';
import { CreateReadinessLevelDto } from './create-readiness-level.dto';

export class UpdateReadinessLevelDto extends PartialType(CreateReadinessLevelDto) {}