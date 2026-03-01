import { PartialType } from '@nestjs/swagger';
import { CreateNoteDto, type CreateNoteParams } from './create-note.dto';

export class UpdateNoteDto extends PartialType(CreateNoteDto) { }

export type UpdateNoteParams = Partial<Omit<CreateNoteParams, 'customerId'>>;
