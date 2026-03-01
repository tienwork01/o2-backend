import {
  Controller, Get,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GetUserDto } from '@n-dtos';
import { AuthClaims, GetUser } from '@n-decorators';
// import { Permission } from '@n-constants';
import { VipTypeService } from './vip-types.service';

@Controller('vip-types')
@ApiTags('vip-types')
export class VipTypeController {
  constructor(private readonly vipTypeService: VipTypeService) { }

  @Get()
  // @Permissions([Permission.GET_VIP_TYPE])
  @AuthClaims()
  async getList(
  @GetUser() user: GetUserDto,
  ) {
    try {
      const platformId = user?.platformId;

      return await this.vipTypeService.findAll(platformId);
    } catch (error) {
      return error;
    }
  }
}
