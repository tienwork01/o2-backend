import {
  Body, Controller, Get, Patch, Query,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { GetUserDto } from '@n-dtos';
import {
  GetUser, AuthClaims, Permissions, AuthMobileToken,
} from '@n-decorators';
import { Permission } from '@n-constants';
import { UpdateSlotSettingsDto } from './dto/update-slot-settings.dto';
import { SlotSettingsService } from './slot-settings.service';
import { FilterSlotSettingsDto } from './dto/filter-slot-settings.dto';

@Controller('slot-settings')
@ApiTags('Slot Settings')
export class SlotSettingsController {
  constructor(private readonly slotSettingsService: SlotSettingsService) { }

  @Patch()
  @Permissions([Permission.UPDATE_SLOT_SETTING])
  @AuthClaims()
  @ApiBody({ type: [UpdateSlotSettingsDto] })
  update(
  @GetUser() user: GetUserDto,
    @Body() data: UpdateSlotSettingsDto[],
  ) {
    return this.slotSettingsService.updateSlotSettings(user.platformId, data);
  }

  @Get()
  @Permissions([Permission.GET_SLOT_SETTING])
  @AuthClaims()
  getSlotSettings(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterSlotSettingsDto,
  ) {
    return this.slotSettingsService.getSlotSettings(user.platformId, filter);
  }

  @Get('for-mobile')
  @AuthMobileToken()
  getSlotSettingsForMobile(
  @Query() filter: FilterSlotSettingsDto,
  ) {
    return this.slotSettingsService.getSlotSettings(1, filter);
  }
}
