import { PartialType } from '@nestjs/swagger';
import { CreateCallResultDto, CreateCallResultParams } from './create-call-result.dto';

export class UpdateCallResultDto extends PartialType(CreateCallResultDto) { }

export type UpdateCallResultParams = Partial<CreateCallResultParams>;
