import { COMMON_CONSTANT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
  Res,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { from } from 'rxjs';
import { CreateOrderDto, ImportOrderDto } from './dtos/create-order.dto';
import { DownloadTemplateOrderDto } from './dtos/download-template-order.dto';
import { FilterPurchasingOrderDto } from './dtos/filter-purchasing-order.dto';
import { GetPriceInfoDto } from './dtos/get-price-info.dto';
import { OrderService } from './order.service';
import { UpdateOrderDto } from './dtos/update-price.dto';

@Controller('purchasing-orders')
@ApiTags('Purchasing Order')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get()
  @Permissions([Permission.GET_PURCHASING_ORDERS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() query: FilterPurchasingOrderDto,
  ) {
    return this.orderService.findAll(user.platformId, query);
  }

  @Post()
  @Permissions([Permission.CREATE_PURCHASING_ORDER])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() body: CreateOrderDto,
  ) {
    return this.orderService.create(user, body);
  }

  @Post('get-price-info')
  @AuthClaims()
  @ApiBody({ type: [GetPriceInfoDto] })
  async getPriceInfo(
  @GetUser() user: GetUserDto,
    @Body() data: GetPriceInfoDto[],
  ) {
    return this.orderService.getPriceInfo(user.platformId, data);
  }

  @Patch('/send/:id')
  @AuthClaims()
  sendOrder(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.orderService.sendOrder(user, id);
  }

  @Patch('/confirm-return/:id')
  @Permissions([Permission.UPDATE_PURCHASING_ORDER])
  @AuthClaims()
  async confirmPurchaseReturnOrder(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.orderService.confirmPurchaseReturnOrder(user, id);
  }

  @Post('import')
  @Permissions([Permission.CREATE_PURCHASING_ORDER])
  @AuthClaims()
  @ApiBody({ type: [ImportOrderDto], isArray: true })
  async import(
  @GetUser() user: GetUserDto,
    @Body() importPriceDto: ImportOrderDto[],
  ) {
    return this.orderService.createMany(
      user,
      importPriceDto,
    );
  }

  @Patch(':id')
  @AuthClaims()
  @Permissions([Permission.UPDATE_PURCHASING_ORDER])
  updateOrder(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderDto,
  ) {
    return this.orderService.updateOrder(user.platformId, id, body);
  }

  @Get('/template')
  @AuthClaims()
  @Permissions([Permission.GET_PURCHASING_ORDERS])
  async getTemplate() {
    return this.orderService.getTemplate();
  }

  @Get('/import-template')
  @Permissions([Permission.GET_PURCHASING_ORDERS])
  @AuthClaims()
  getImportTemplate(
  @GetUser() user: GetUserDto,
    @Query() query: DownloadTemplateOrderDto,
  ) {
    return this.orderService.getForTemplate(
      user?.platformId,
      query,
    );
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_PURCHASING_ORDERS])
  @AuthClaims()
  async export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterPurchasingOrderDto,
  ) {
    const platformId = user?.platformId;
    const hasPermissionBranchIds = user?.branchIds;
    if (!Array.isArray(hasPermissionBranchIds) || hasPermissionBranchIds.length === 0) {
      return [];
    }

    const createFetchFunc = (offset: number) => from(this.orderService.export(platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Patch('update-price/:id')
  @AuthClaims()
  @Permissions([Permission.UPDATE_PURCHASING_ORDER])
  updateOrderPrice(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.orderService.updateOrderItemPrices(user.platformId, id);
  }

  @Get('/by-code/:code')
  @AuthClaims()
  @Permissions([Permission.GET_PURCHASING_ORDER])
  getOrderByCode(
  @GetUser() user: GetUserDto,
    @Param('code') code: string,
  ) {
    return this.orderService.getDetailsByCode(user.platformId, code);
  }

  @Get(':id')
  @Permissions([Permission.GET_PURCHASING_ORDER])
  @AuthClaims()
  getOrder(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.orderService.getOrder(user.platformId, id);
  }

  @Patch(':id/cancel')
  @Permissions([Permission.UPDATE_PURCHASING_PRICE])
  @AuthClaims()
  cancelOrder(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.orderService.cancelOrder(user.platformId, id);
  }
}
