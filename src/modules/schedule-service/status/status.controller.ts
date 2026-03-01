import {
  Controller, Get,
} from '@nestjs/common';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { StatusService } from './status.service';

@Controller('appointment-status')
@ApiTags('Schedule Status')
export class StatusController {
  constructor(private readonly statusService: StatusService) {}

  @Get()
  @Permissions([Permission.GET_APPOINTMENTS])
  @AuthClaims()
  findAll(@GetUser() user: GetUserDto) {
    const { platformId } = user;
    return this.statusService.getListStatus(platformId);
  }
}
