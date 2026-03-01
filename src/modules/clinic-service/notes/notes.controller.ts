import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body, Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CreateNoteDto } from './dtos/create-note.dto';
import { UpdateNoteDto } from './dtos/update-note.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterNoteDto, FilterNoteParams } from './dtos/filter-note.dto';
import { NoteService } from './notes.service';

@Controller('notes')
@ApiTags('Notes')
export class NoteController {
  constructor(private readonly noteService: NoteService) { }

  @Get('/visits')
  @Permissions([Permission.GET_CUSTOMER])
  @AuthClaims()
  async getListNote(
  @GetUser() user: GetUserDto,
    @Query() {
      byMe, page, pageSize, visitId, customerId,
    }: FilterNoteDto,
  ) {
    const platformId = user?.platformId;

    const newFilter: FilterNoteParams = {
      byMe, page, pageSize, visitId, customerId,
    };
    if (newFilter.byMe) {
      newFilter.receivedTitleIds = user.titleIds;
    }

    return this.noteService.getListNote(platformId, newFilter);
  }

  @Post('/visits/:id')
  @Permissions([Permission.CREATE_CUSTOMER_NOTE])
  @AuthClaims()
  @ApiOkResponse({ type: CreateNoteDto })
  async createNote(
  @Param('id', ParseIntPipe) visitId: number,
    @GetUser() user: GetUserDto,
    @Body() data: CreateNoteDto,
  ) {
    const creatorInfo: CreatorInfo = {
      creatorPhone: user.phone,
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };

    return this.noteService.createNote(user.platformId, { ...data, visitId }, creatorInfo);
  }

  @Put('/visits/:noteId')
  @Permissions([Permission.UPDATE_CUSTOMER_NOTE])
  @AuthClaims()
  async updateNote(
  @Param('noteId', ParseIntPipe) noteId: number,
    @Body() data: UpdateNoteDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.noteService.updateNote(noteId, platformId, data);
  }

  @Delete('/visits/:noteId')
  @Permissions([Permission.UPDATE_CUSTOMER_NOTE])
  @AuthClaims()
  async deleteNote(
  @Param('noteId', ParseIntPipe) noteId: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    const creatorId = user?.id;
    return this.noteService.deleteNote(noteId, platformId, creatorId);
  }
}
