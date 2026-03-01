import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller,
  Get,
  Patch,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UpdateCapacityHistoryOptionsDto } from './dto/update-capacity-history-options.dto';
import { CapacityHistoryOptionsService } from './capacity-history-options.service';

@Controller('report/capacity-history-options')
@ApiTags('Report Capacity History Options')
export class CapacityHistoryOptionsController {
  constructor(private readonly capacityHistoryOptionsService: CapacityHistoryOptionsService) {}

  @Get()
  @AuthClaims()
  async findMany(
  @GetUser() user: GetUserDto,
  ) {
    return this.capacityHistoryOptionsService.findMany(user.platformId);
  }

  @Patch()
  @Permissions([Permission.UPDATE_REPORT_CAPACITY_HISTORY_OPTION])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Body() payload: UpdateCapacityHistoryOptionsDto,
  ) {
    return this.capacityHistoryOptionsService.update(
      user,
      payload.timeFrameDays ?? [],
    );
  }
}
