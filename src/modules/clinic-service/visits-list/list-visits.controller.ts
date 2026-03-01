import {
  Controller, Get, Param, ParseIntPipe, Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { COMMON_CONSTANT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { SseHeader } from '@n-decorators/sse-decorator';
import { Response } from 'express';
import { from } from 'rxjs';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { ListVisitsService } from './list-visits.service';
import { FilterListVisitsDto } from './dto/filter-list-visits.dto';

@Controller('list-visits')
@ApiTags('Visits')
export class ListVisitsController {
  constructor(
    private readonly listVisitsService: ListVisitsService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get()
  @Permissions([Permission.GET_LIST_VISITS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterListVisitsDto,
  ) {
    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    return this.listVisitsService.getListVisits(user, filter);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_VISITS])
  @AuthClaims()
  async exportVisits(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterListVisitsDto,
  ) {
    const filterWithDoctorAuthority = await this.listVisitsService.filterWithDoctorAuthority(user, filter);

    const customFilter = this.listVisitsService.customFilter(filterWithDoctorAuthority);

    const createFetchFunc = (offset: number) => from(this.listVisitsService.exportVisits(customFilter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset, user.platformId));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get(':id')
  @Permissions([Permission.GET_VISIT])
  @AuthClaims()
  async findById(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const result = await this.listVisitsService.getVisitById(user, id);
    return result;
  }
}
