import { PartialType } from '@nestjs/swagger';
import { CreateLesionDto } from './create-lesion.dto';

export class UpdateLesionDto extends PartialType(CreateLesionDto) {}
