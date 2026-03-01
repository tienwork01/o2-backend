import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateLeadNoteDto } from './create-note.dto';

export class UpdateLeadNoteDto extends PartialType(OmitType(CreateLeadNoteDto, ['leadId'])) {

}
