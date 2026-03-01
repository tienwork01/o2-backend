import { COMMON_CONSTANT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import {
  Body,
  Controller, Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { CreatorType } from '@prisma/client';
import { Response } from 'express';
import { from } from 'rxjs';
import { CallTaskService } from './call-task.service';
import { CreateCallTaskDto, ImportPicDto } from './dto/create-call-task.dto';
import { FilterCallTaskDto, FilterCallTaskParams } from './dto/filter-call-task.dto';
import { ToggleCallTaskDto, UpdateCallTaskDto } from './dto/update-call-task.dto';

@ApiTags('Call Task')
@Controller('call-tasks')
export class CallTaskController {
  constructor(
    private readonly callTaskService: CallTaskService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_CALL_TASKS])
  @AuthClaims()
  export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterCallTaskDto,
  ) {
    delete filter.page;
    delete filter.pageSize;

    let newFilter: FilterCallTaskParams = {};
    if (filter.byMe) {
      delete filter.byMe;
      newFilter = { ...filter, userId: user.id };
    } else {
      newFilter = { ...filter };
    }

    const createFetchFunc = (offset: number) => from(this.callTaskService.export(user.platformId, newFilter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('template/call-task')
  @Permissions([Permission.GET_CALL_TASKS])
  @AuthClaims()
  getForTemplateCallTask(
  @GetUser() user: GetUserDto,
  ) {
    return this.callTaskService.getForTemplateCallTask(user.platformId);
  }

  @Get('template/pic')
  @Permissions([Permission.GET_CALL_TASKS])
  @AuthClaims()
  getForTemplatePic(
  @GetUser() user: GetUserDto,
  ) {
    return this.callTaskService.getForTemplatePic(user.platformId);
  }

  @Post('import/call-task')
  @Permissions([Permission.CREATE_CALL_TASK])
  @AuthClaims()
  @ApiBody({ type: [CreateCallTaskDto] })
  importCallTask(
  @GetUser() user: GetUserDto,
    @Body() data: CreateCallTaskDto[],
  ) {
    return this.callTaskService.importCallTask(user, data);
  }

  @Put('import/pic')
  @Permissions([Permission.CREATE_CALL_TASK])
  @AuthClaims()
  @ApiBody({ type: [ImportPicDto] })
  importPic(
  @GetUser() user: GetUserDto,
    @Body() data: ImportPicDto[],
  ) {
    return this.callTaskService.importPic(user.platformId, data);
  }

  @Get('force-update/status')
  @AuthClaims()
  @Permissions([Permission.GET_CALL_TASKS])
  async getStatus() {
    return this.callTaskService.getStatus();
  }

  @Post('force-update')
  @Permissions([Permission.UPDATE_CALL_TASK])
  @AuthClaims()
  async triggerForceUpdate(@GetUser() user: GetUserDto) {
    return this.callTaskService.forceUpdate(user.platformId);
  }

  @Get(':id')
  @Permissions([Permission.GET_CALL_TASK])
  @AuthClaims()
  findOne(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.callTaskService.findOne(user.platformId, id);
  }

  @Put('detail/:id')
  @Permissions([Permission.UPDATE_CALL_TASK])
  @AuthClaims()
  updateCallTask(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateCallTaskDto,
  ) {
    return this.callTaskService.updateCallTask(user.platformId, id, data);
  }

  @Put(':id')
  @Permissions([Permission.UPDATE_CALL_TASK])
  @AuthClaims()
  update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateCallTaskDto,
  ) {
    return this.callTaskService.update(user.platformId, id, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_CALL_TASK])
  @AuthClaims()
  toggle(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: ToggleCallTaskDto,
  ) {
    return this.callTaskService.update(user.platformId, id, data);
  }

  @Get()
  @Permissions([Permission.GET_CALL_TASKS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterCallTaskDto,
  ) {
    let newFilter: FilterCallTaskParams = {};
    if (filter.byMe) {
      delete filter.byMe;
      newFilter = { ...filter, userId: user.id };
      return this.callTaskService.findAll(user.platformId, newFilter);
    }

    return this.callTaskService.findAll(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_CALL_TASK])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateCallTaskDto,
  ) {
    return this.callTaskService.create({
      ...data,
      platformId: user.platformId,
      creatorId: user.id,
      creatorName: user.name,
      creatorType: CreatorType.STAFF,
    });
  }

  @Get('/phoneNumber/:callTaskId')
  @Permissions([Permission.GET_CALL_TASKS])
  @AuthClaims()
  findAnonymousPhone(
  @GetUser() user: GetUserDto,
    @Param('callTaskId', ParseIntPipe) callTaskId: number,
  ) {
    return this.callTaskService.findAnonymousPhone(user.platformId, callTaskId);
  }

  @Get('customer/:customerId')
  @Permissions([Permission.GET_CALL_TASKS])
  @AuthClaims()
  findByCustomerId(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
    @Query() filter: PaginationParamsDto,
  ) {
    return this.callTaskService.findByCustomerId(user.platformId, customerId, filter);
  }
}
