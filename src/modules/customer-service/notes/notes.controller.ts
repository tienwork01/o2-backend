import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AuthClaims, Permissions, GetUser } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import { Permission } from '@n-constants';
import { FilterNoteDto, FilterNoteParams } from './dtos/filter-note.dto';
import { NotesService } from './notes.service';
import { CreateNoteDto } from './dtos/create-note.dto';
import { UpdateNoteDto } from './dtos/update-note.dto';
import { CreatorInfo } from './dtos/creator-info.dto';

@Controller('notes')
@ApiTags('Note')
export class NotesController {
  constructor(private readonly noteService: NotesService) { }

  @Get()
  @Permissions([Permission.GET_CUSTOMER])
  @AuthClaims()
  async getListNote(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterNoteDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    try {
      const platformId = user?.platformId;

      const newFilter: FilterNoteParams = filter;

      if (newFilter.byMe) {
        newFilter.receivedTitleIds = user.titleIds;
      }

      return await this.noteService.getListNote(platformId, page, pageSize, newFilter);
    } catch (error) {
      return error;
    }
  }

  @Post()
  @Permissions([Permission.CREATE_CUSTOMER_NOTE])
  @AuthClaims()
  @ApiOkResponse({ type: CreateNoteDto })
  async createNote(@GetUser() user: GetUserDto, @Body() data: CreateNoteDto) {
    const creatorInfo: CreatorInfo = {
      creatorPhone: user.phone,
      creatorId: user.id,
      creatorName: user.name,
      creatorAvatar: user.avatarUrl,
      creatorTitleIds: user.titleIds,
    };

    return this.noteService.createNote(user.platformId, data, creatorInfo);
  }

  @Put(':id')
  @Permissions([Permission.UPDATE_CUSTOMER_NOTE])
  @AuthClaims()
  async updateNote(
  @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateNoteDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.noteService.updateNote(id, platformId, data);
  }

  @Delete(':id')
  @Permissions([Permission.UPDATE_CUSTOMER_NOTE])
  @AuthClaims()
  async deleteNote(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    const creatorId = user?.id;
    return this.noteService.deleteNote(id, platformId, creatorId);
  }
}
