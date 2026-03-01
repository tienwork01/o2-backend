import { PartialType } from '@nestjs/swagger';
import { CreateAssignedTitleDto, CreateAssignedTitleParams } from './create-assigned-title.dto';

export class UpdateAssignedTitleDto extends PartialType(CreateAssignedTitleDto) { }

export type UpdateAssignedTitleParams = Partial<CreateAssignedTitleParams>;
