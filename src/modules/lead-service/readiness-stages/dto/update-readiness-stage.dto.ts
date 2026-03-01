import { PartialType } from '@nestjs/swagger';
import { CreateReadinessStageDto } from './create-readiness-stage.dto';

export class UpdateReadinessStageDto extends PartialType(CreateReadinessStageDto) {}