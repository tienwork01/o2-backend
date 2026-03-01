import {
  Body, Controller, Get, Param, ParseIntPipe, Post, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { CreateZoneTransferDto } from './dto/create-zone-transfer.dto';
import { FilterZoneTransferDto } from './dto/filter-zone-transfer.dto';
import { ZoneTransferService } from './zone-transfer.service';

@Controller('zone-transfers')
@ApiTags('Zone Transfer')
export class ZoneTransferController {
  constructor(private readonly zoneTransferService: ZoneTransferService) { }

  @Get()
  @Permissions([Permission.GET_ZONE_TRANSFERS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterZoneTransferDto,
  ) {
    const { platformId } = user;
    return this.zoneTransferService.findAll(platformId, filter);
  }

  @Get('/export')
  @Permissions([Permission.EXPORT_ZONE_TRANSFERS])
  @AuthClaims()
  export(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterZoneTransferDto,
  ) {
    const { platformId } = user;
    return this.zoneTransferService.export(platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_ZONE_TRANSFER])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateZoneTransferDto,
  ) {
    return this.zoneTransferService.create(user, data);
  }

  @Get(':id')
  @Permissions([Permission.GET_ZONE_TRANSFER])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const { platformId } = user;
    return this.zoneTransferService.findOne(id, platformId);
  }
}
