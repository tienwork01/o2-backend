import { PartialType } from '@nestjs/swagger';
import { CreateAcneLevelDto } from './create-acne-level.dto';

export class UpdateAcneLevelDto extends PartialType(CreateAcneLevelDto) {}
