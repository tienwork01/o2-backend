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
  Query,
} from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CreateNoteDto } from './dtos/create-note.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterNoteDto, FilterNoteParams } from './dtos/filter-note.dto';
import { CallNoteService } from './call-notes.service';

@Controller('call-notes')
@ApiTags('Call Notes')
export class CallNoteController {
  constructor(private readonly callNoteService: CallNoteService) { }

  @Get()
  @Permissions([Permission.GET_CALL_NOTES])
  @AuthClaims()
  async getListNote(
  @GetUser() user: GetUserDto,
    @Query() {
      page, pageSize, customerId,
    }: FilterNoteDto,
  ) {
    const platformId = user?.platformId;

    const newFilter: FilterNoteParams = {
      page, pageSize, customerId,
    };

    return this.callNoteService.getListNote(platformId, newFilter);
  }

  @Post()
  @Permissions([Permission.CREATE_CALL_NOTE])
  @AuthClaims()
  @ApiOkResponse({ type: CreateNoteDto })
  async createNote(
  @GetUser() user: GetUserDto,
    @Body() data: CreateNoteDto,
  ) {
    const creatorInfo: CreatorInfo = {
      creatorId: user.id,
      creatorName: user.name,
    };

    return this.callNoteService.createNote(user.platformId, data, creatorInfo);
  }

  @Delete(':noteId')
  @Permissions([Permission.UPDATE_CALL_NOTE])
  @AuthClaims()
  async deleteNote(
  @Param('noteId', ParseIntPipe) noteId: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.callNoteService.deleteNote(noteId, platformId);
  }
}
