import {
  Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, Delete,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';
import { ImportantNoteService } from './important-notes.service';
import { CreateImportantNoteDto } from './dtos/create-important-note.dto';
import { CreatorInfo } from './dtos/creator-info.dto';
import { FilterImportantNoteDto, FilterImportantNoteParams } from './dtos/filter-important-note.dto';
import { UpdateImportantNoteDto } from './dtos/update-important-note.dto';

@Controller('important-notes')
@ApiTags('Important-notes')
export class ImportantNoteController {
  constructor(private readonly importantNoteService: ImportantNoteService) { }

  @Get()
  @Permissions([Permission.GET_CUSTOMERS])
  @AuthClaims()
  async getList(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterImportantNoteDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    try {
      const platformId = user?.platformId;

      const newFilter: FilterImportantNoteParams = filter;

      return await this.importantNoteService.getList(platformId, page, pageSize, newFilter);
    } catch (error) {
      return error;
    }
  }

  @Post()
  @Permissions([Permission.CREATE_CUSTOMER_NOTE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateImportantNoteDto,
  ) {
    const platformId = user?.platformId;
    const creatorInfo: CreatorInfo = {
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };

    return this.importantNoteService.create(platformId, data, creatorInfo);
  }

  @Put(':id')
  @Permissions([Permission.UPDATE_CUSTOMER_NOTE])
  @AuthClaims()
  async update(
  @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateImportantNoteDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.importantNoteService.update(id, platformId, data);
  }

  @Delete(':id')
  @Permissions([Permission.UPDATE_CUSTOMER_NOTE])
  @AuthClaims()
  async delete(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.importantNoteService.delete(id, platformId);
  }
}
