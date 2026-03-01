import { COMMON_CONSTANT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags } from '@nestjs/swagger';
import { SseHeader } from '@n-decorators/sse-decorator';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { from } from 'rxjs';
import { CallLogService } from './call-log.service';
import { FilterCallLogDto } from './dto/filter-call-log.dto';
import { UpdateCallLogDto } from './dto/update-call-log.dto';
import { CreateCallLogDto } from './dto/create-call-log.dto';
import { FilterUserDto } from './dto/filter-user.dto';

@ApiTags('Call Log')
@Controller('call-logs')
export class CallLogController {
  constructor(
    private readonly callLogService: CallLogService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get('/user')
  @Permissions([Permission.GET_CALL_LOGS])
  @AuthClaims()
  findUser(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterUserDto,
  ) {
    return this.callLogService.findUser(user.platformId, filter);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_CALL_LOGS])
  @AuthClaims()
  export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterCallLogDto,
  ) {
    delete filter.page;
    delete filter.pageSize;

    const createFetchFunc = (offset: number) => from(this.callLogService.export(user.platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get()
  @Permissions([Permission.GET_CALL_LOGS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterCallLogDto,
  ) {
    return this.callLogService.findAll(user.platformId, filter);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_CALL_LOG])
  @AuthClaims()
  update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateCallLogDto,
  ) {
    return this.callLogService.update(user, id, data);
  }

  @Post()
  @Permissions([Permission.CREATE_CALL_LOG])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateCallLogDto,
  ) {
    return this.callLogService.create(user, data);
  }

  @Get(':id')
  @Permissions([Permission.GET_CALL_LOGS])
  @AuthClaims()
  findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.callLogService.findById(user, id);
  }
}
