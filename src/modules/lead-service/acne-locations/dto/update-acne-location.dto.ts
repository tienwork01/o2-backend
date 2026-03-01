import { PartialType } from '@nestjs/swagger';
import { CreateAcneLocationDto } from './create-acne-location.dto';

export class UpdateAcneLocationDto extends PartialType(CreateAcneLocationDto) {}

