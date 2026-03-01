import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body, Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateLeadNoteDto } from './dtos/create-note.dto';
import { UpdateLeadNoteDto } from './dtos/update-note.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterLeadNoteDto } from './dtos/filter-note.dto';
import { LeadNoteService } from './lead-notes.service';

@Controller('lead-notes')
@ApiTags('LeadNotes')
export class LeadNoteController {
  constructor(private readonly leadNoteService: LeadNoteService) { }

  @Get()
  @Permissions([Permission.GET_LEAD_NOTES])
  @AuthClaims()
  async getListNote(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterLeadNoteDto,
  ) {
    const platformId = user?.platformId;

    return this.leadNoteService.getListNote(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_LEAD_NOTE])
  @AuthClaims()
  async createLeadNote(
  @GetUser() user: GetUserDto,
    @Body() data: CreateLeadNoteDto,
  ) {
    const creatorInfo: CreatorInfo = {
      creatorPhone: user.phone,
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };

    return this.leadNoteService.createNote(user.platformId, data, creatorInfo);
  }

  @Patch('/:noteId')
  @Permissions([Permission.UPDATE_LEAD_NOTE])
  @AuthClaims()
  async updateNote(
  @Param('noteId', ParseIntPipe) noteId: number,
    @Body() data: UpdateLeadNoteDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    const creatorInfo: CreatorInfo = {
      creatorPhone: user.phone,
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };
    return this.leadNoteService.updateNote(noteId, platformId, data, creatorInfo);
  }

  @Delete('/:noteId')
  @Permissions([Permission.UPDATE_LEAD_NOTE])
  @AuthClaims()
  async deleteNote(
  @Param('noteId', ParseIntPipe) noteId: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    const creatorId = user?.id;
    return this.leadNoteService.deleteNote(noteId, platformId, creatorId);
  }
}
