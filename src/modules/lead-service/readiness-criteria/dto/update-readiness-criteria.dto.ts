import { PartialType } from '@nestjs/swagger';
import { CreateReadinessCriteriaDto } from './create-readiness-criteria.dto';

export class UpdateReadinessCriteriaDto extends PartialType(CreateReadinessCriteriaDto) {}