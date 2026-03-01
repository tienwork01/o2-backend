import { PartialType } from '@nestjs/swagger';
import { CreateImportantNoteDto, type CreateImportantNoteParams } from './create-important-note.dto';

export class UpdateImportantNoteDto extends PartialType(CreateImportantNoteDto) { }

export type UpdateImportantNoteParams = Partial<Omit<CreateImportantNoteParams, 'customerId'>>;
