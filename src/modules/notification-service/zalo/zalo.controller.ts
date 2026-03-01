import {
  Controller,
  Get,
  Query,
} from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';

import { AuthClaims, GetUser } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { ZaloService } from './zalo.service';
import { ZaloChannelType } from './factories/zalo-fns-sender.interface';
import { FilterZaloOaDto } from './dto/filter-zalo-oa.dto';

@Controller('zalo')
@ApiTags('Zalo')
export class ZaloController {
  constructor(
    private readonly zaloService: ZaloService,
  ) { }

  @Get('login')
  @AuthClaims()
  @ApiQuery({
    name: 'channel', enum: ZaloChannelType, required: false, description: 'Zalo channel type (OTP or CARE)',
  })
  createAuthRequest(@Query('channel') channel?: string) {
    const channelType = channel === ZaloChannelType.CARE ? ZaloChannelType.CARE : ZaloChannelType.OTP;
    return this.zaloService.createAuthRequest(channelType);
  }

  @Get('callback')
  @ApiQuery({ name: 'code', required: true, description: 'Authorization code from Zalo' })
  @ApiQuery({ name: 'state', required: true, description: 'State parameter for OAuth flow' })
  async handleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
  ) {
    return this.zaloService.handleCallback(code, state);
  }

  @Get('oa-accounts')
  @AuthClaims()
  getZaloOaAccounts(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterZaloOaDto,
  ) {
    const { platformId } = user;
    return this.zaloService.getZaloOaList(platformId, filter);
  }
}
