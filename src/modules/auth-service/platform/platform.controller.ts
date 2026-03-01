import {
  Body, Controller, Get, Param, Patch,
} from '@nestjs/common';

import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';
import { ApiTags } from '@nestjs/swagger';
import { GetUserDto } from '@n-dtos';
import { PlatformService } from './platform.service';
import { UpdatePlatformDto } from './dto/update-platform.dto';

@Controller('platform')
@ApiTags('Platform')
export class PlatformController {
  constructor(private readonly platformService: PlatformService) {}

  @Get(':id')
  // @ApiOkResponse({ type: UpdatePlatformDto })
  findOne(@Param('id') id: string) {
    return this.platformService.getPlatformById(+id);
  }

  @Patch()
  @Permissions([Permission.UPDATE_PLATFORM])
  @AuthClaims()
  async updatePlatform(
  @GetUser() user: GetUserDto,
    @Body() data: UpdatePlatformDto,
  ) {
    const platformId = user?.platformId;
    return this.platformService.updatePlatform(platformId, data);
  }
}
