import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body, Controller, Delete, Get,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CoordinationService } from './coordination.service';
import { AssignStaffDto } from './dto/assign-staff.dto';
import { FilterCoordinationDto, FilterMyQueueDto } from './dto/filter-coordination.dto';

@Controller('coordinations')
@ApiTags('Coordinations')
export class CoordinationController {
  constructor(
    private readonly coordinatorsService: CoordinationService,
  ) { }

  @Get('/queue')
  @Permissions([Permission.GET_VISITS])
  @AuthClaims()
  getQueuesByBranch(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterCoordinationDto,
  ) {
    return this.coordinatorsService.findQueueByBranchForCoordinator(user.platformId, filter.branchId);
  }

  @Patch('/queues/:id')
  @Permissions([Permission.UPDATE_QUEUE])
  @AuthClaims()
  disableQueue(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body('isReceiving', ParseBoolPipe) isReceiving: boolean,
  ) {
    return this.coordinatorsService.toggleReceivingQueue(user.platformId, id, isReceiving);
  }

  @Post('/assign-staff')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  assignStaffToService(
  @GetUser() user: GetUserDto,
    @Body() assignStaffDto: AssignStaffDto,
  ) {
    return this.coordinatorsService.assignStaff(user.platformId, assignStaffDto);
  }

  @Get('/my-queues')
  @Permissions([Permission.GET_VISITS])
  @AuthClaims()
  getMyQueue(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterMyQueueDto,
  ) {
    return this.coordinatorsService.getMyQueues(user.platformId, user.id, Number(filter.branchId));
  }

  @Get('/my-queues/:queueId')
  @Permissions([Permission.GET_VISITS])
  @AuthClaims()
  getMyQueueByQueueId(
  @GetUser() user: GetUserDto,
    @Param('queueId', ParseIntPipe) queueId: number,
    @Query() filter: FilterMyQueueDto,
  ) {
    return this.coordinatorsService.getMyQueuesByQueueId(user.platformId, user.id, queueId, filter.search);
  }

  @Patch('/visit-movements/:id')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  hideVisit(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body('isHidden', ParseBoolPipe) isHidden: boolean,
  ) {
    return this.coordinatorsService.toggleVisitMovement(user.platformId, id, isHidden);
  }

  @Delete('/visits/:id')
  @Permissions([Permission.UPDATE_VISIT]) // TODO: change
  @AuthClaims()
  deleteVisit(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.coordinatorsService.deleteVisit(user, id);
  }

  @Patch('/visits/:id')
  @Permissions([Permission.COMPLETE_VISIT]) // TODO: change
  @AuthClaims()
  closeVisit(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.coordinatorsService.closeVisit(user, id);
  }

  @Get()
  @Permissions([Permission.GET_VISITS])
  @AuthClaims()
  getVisits(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterCoordinationDto,
  ) {
    return this.coordinatorsService.getVisits(user.platformId, filter);
  }
}
