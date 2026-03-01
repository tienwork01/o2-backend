import { AuthMobileToken, GetUser } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Controller, Get, Param, Query
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MobileOrderService } from './mobile-order.service';

@Controller('mobile-order')
@ApiTags('Mobile Customers')
export class MobileOrderController {
  constructor(private readonly mobileOrderService: MobileOrderService) {}

  @Get('selling-order/:visitId')
  @AuthMobileToken()
  async getListSOByVisitId(
  @GetUser() user: GetUserDto,
    @Query() filter: PaginationParamsDto,
    @Param('visitId') visitId: number,
  ) {
    const { platformId } = user;
    return this.mobileOrderService.getListSOByVisitId(platformId, visitId, filter);
  }

  @Get('selling-order-return/:visitId')
  @AuthMobileToken()
  async getListSORByVisitId(
  @GetUser() user: GetUserDto,
    @Query() filter: PaginationParamsDto,
    @Param('visitId') visitId: number,
  ) {
    const { platformId } = user;
    return this.mobileOrderService.getListSORByVisitId(platformId, visitId, filter);
  }
}
