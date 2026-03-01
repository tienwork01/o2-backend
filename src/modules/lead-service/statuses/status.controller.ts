import {
  Controller, Get, Param, ParseIntPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { StatusService } from './status.service';

@Controller('lead-status')
@ApiTags('Lead Statuses')
export class StatusController {
  constructor(private readonly statusService: StatusService) { }

  @Get('transitions')
  @AuthClaims()
  getStatusTransitions(
  @GetUser() user: GetUserDto,
  ) {
    return this.statusService.getStatusTransitions(user.platformId);
  }

  @Get('/:id/for-update')
  @AuthClaims()
  getStatusesForUpdate(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.statusService.getStatusesForUpdate(user.platformId, id);
  }
}
