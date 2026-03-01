import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  AuthClaims, GetUser, Permissions,
} from '@n-decorators';
import { COMMON_CONSTANT, Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { ComplaintsService } from './complaints.service';
import { CreateComplaintDto } from './dto/create-complaint.dto';
import { CreatorInfo } from './dto/creator-info.dto';
import { FilterComplaintDto } from './dto/filter-complaint.dto';
import { UpdateComplaintDto } from './dto/update-customer.dto';
import { ImportComplaintDto } from './dto/import-complaint.dto';
import { SseHeader } from '@n-decorators/sse-decorator';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { Response } from 'express';
import { from } from 'rxjs';

@Controller('complaints')
@ApiTags('Complaint')
export class ComplaintsController {
  constructor(
    private readonly complaintsService: ComplaintsService,
    private readonly streamingService: StreamingService,
  ) { }

  @Post()
  @Permissions([Permission.CREATE_COMPLAINT])
  @AuthClaims()
  @ApiOkResponse({ type: CreateComplaintDto })
  async createComplaint(@Body() data: CreateComplaintDto, @GetUser() user: GetUserDto) {
    const platformId = user?.platformId;
    const creatorInfo: CreatorInfo = {
      creatorPhone: user.phone,
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };
    return this.complaintsService.createComplaint(platformId, data, creatorInfo);
  }

  @Get()
  @Permissions([Permission.GET_COMPLAINT])
  @AuthClaims()
  findAll(
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterComplaintDto,
  ) {
    return this.complaintsService.findAll(user.platformId, filter);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_COMPLAINT])
  @AuthClaims()
  async updateComplaint(
    @Param('id') id: string,
    @Body() data: UpdateComplaintDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.complaintsService.updateComplaintById(platformId, +id, data);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_COMPLAINT])
  @AuthClaims()
  async exportComplaints(
    @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterComplaintDto,
  ) {
    const platformId = user?.platformId;
    const createFetchFunc = (offset: number) => from(this.complaintsService.export(platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('template')
  @Permissions([Permission.EXPORT_COMPLAINT])
  @AuthClaims()
  async getTemplate(
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.complaintsService.getTemplate(platformId);
  }

  @Post('import')
  @Permissions([Permission.CREATE_COMPLAINT])
  @AuthClaims()
  async importComplaint(@Body() data: ImportComplaintDto[], @GetUser() user: GetUserDto) {
    const platformId = user?.platformId;
    return this.complaintsService.import(platformId, data);
  }

  @Delete(':id')
  @Permissions([Permission.UPDATE_COMPLAINT])
  @AuthClaims()
  async deleteComplaint(
    @Param('id') id: string,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.complaintsService.deleteComplaintById(platformId, +id);
  }

  @Get(':id')
  @Permissions([Permission.GET_COMPLAINT])
  @AuthClaims()
  findComplaintById(
    @Param('id') id: string,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.complaintsService.getComplaintById(platformId, +id);
  }

  @Get('customer/:customerId/count-type')
  @Permissions([Permission.GET_COMPLAINT])
  @AuthClaims()
  async countTypeComplaint(
    @Param('customerId') customerId: string,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterComplaintDto,
  ) {
    const platformId = user?.platformId;
    return this.complaintsService.countTypeComplaint(platformId, +customerId, filter);
  }
}
