import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { CommissionTypeService } from './commission-types.service';

@Controller('product-commission-types')
@ApiTags('Product Commissions')
export class CommissionTypeController {
  constructor(private readonly commissionTypeService: CommissionTypeService) { }

  @Get()
  @Permissions([Permission.GET_COMMISSIONS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
  ) {
    return this.commissionTypeService.findAll(user.platformId);
  }
}
