import {
  Body,
  Controller,
  Get,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { Controller as Api } from './dto/event-tracker.controller.dto';
import { EventTrackerService } from './event-tracker.service';

@Controller('problems')
@ApiTags('Event Tracker')
export class EventTrackerController {
  constructor(
    private readonly eventTrackerService: EventTrackerService,
  ) { }

  @Post()
  receiveProblemEvent(
  @GetUser() user: GetUserDto,
    @Body() request: Api.ReceiveProblemRequest,
  ) {
    return this.eventTrackerService.receiveProblemEvent({
      eventObjectKey: request.eventObjectKey,
      eventObjectType: request.eventObjectType,
      eventType: request.eventType,
      message: request.message,
      fromService: request.fromService,
      platformId: user?.platformId,
      traceId: request.traceId,
      userId: user?.id,
      userName: user?.name,
    });
  }

  @Get()
  async getProblems(
  @Query() query: Api.GetProblemsRequest,
    @GetUser() user: GetUserDto,
  ) {
    return this.eventTrackerService.getProblems({
      platformId: user.platformId,
      status: query.status,
    });
  }

  @Post('update')
  async updateProblem(
  @GetUser() user: GetUserDto,
    @Query() query: Api.UpdateProblemRequest,
  ) {
    return this.eventTrackerService.updateProblem({
      id: query.id,
      platformId: user.platformId,
      status: query.status,
    });
  }
}
