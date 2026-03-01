import { COMMON_CONSTANT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
  Res,
} from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { SseHeader } from '@n-decorators/sse-decorator';
import { Response } from 'express';
import { from } from 'rxjs';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import {
  CancelOrderService,
  CreateOrderWithPromotionsService,
  GetOrderByIdService,
  OrderService,
  UpdateOrderPaymentService,
} from './services';
import {
  CreateOrderDto,
  CreateOrderWithBarcodesDto,
  CreateOrderWithPromotionsAndBarcodesDto,
  CreateOrderWithPromotionsDto,
  FilterOrderDto,
  ChangePaymentMethodAndCashierDto,
  UpdateCashierDto,
  UpdateOrderDto,
  UpdateOrderPaymentDto,
  UpdateOrderWithBarcodesDto,
  UpdateOrderWithPromotionsAndBarcodesDto,
  UpdateOrderWithPromotionsDto,
} from './dtos';
import { UpdateConsultorDto } from './dtos/update-consultor.dto';
import { UpdateOrderWithPromotionsService } from './services/update-order-with-promotions.service';

@Controller('orders')
@ApiTags('Order')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly createOrderService: CreateOrderWithPromotionsService,
    private readonly getOrderByIdService: GetOrderByIdService,
    private readonly cancelOrderService: CancelOrderService,
    private readonly updateOrderService: UpdateOrderWithPromotionsService,
    private readonly updateOrderPaymentService: UpdateOrderPaymentService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get()
  @Permissions([Permission.GET_ORDERS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterOrderDto,
  ) {
    return this.orderService.findAll(user.platformId, filter);
  }

  @Get('has-service-product/:id')
  @Permissions([Permission.GET_ORDER])
  @AuthClaims()
  checkOrderHasServiceProduct(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const { platformId } = user;
    return this.orderService.checkOrderHasServiceProduct(platformId, id);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_ORDERS])
  @AuthClaims()
  export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterOrderDto,
  ) {
    const createFetchFunc = (offset: number) => from(this.orderService.export(user.platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('reference-code/:referenceCode')
  @Permissions([Permission.EXPORT_ORDERS])
  @AuthClaims()
  getOrdersByReferenceCode(
  @GetUser() user: GetUserDto,
    @Param('referenceCode') referenceCode: string,
  ) {
    return this.orderService.getOrdersByReferenceCode(
      user.platformId,
      referenceCode,
    );
  }

  @Post()
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderDto })
  createOrder(
  @GetUser() user: GetUserDto,
    @Body() body: CreateOrderDto,
  ) {
    return this.createOrderService.createOrder(user, body);
  }

  @Post('check-available-quantity/:id')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderDto })
  returnOrder(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() body: UpdateOrderPaymentDto,
  ) {
    return this.createOrderService.checkAvailableQuantity(user, id, body);
  }

  @Post('create-with-barcodes')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderWithBarcodesDto })
  createOrderWithBarcodes(
  @GetUser() user: GetUserDto,
    @Body() body: CreateOrderWithBarcodesDto,
  ) {
    return this.createOrderService.createOrderWithBarcodes(user, body);
  }

  @Post('create-with-promotions')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderWithPromotionsDto })
  createOrderWithPromotion(
  @GetUser() user: GetUserDto,
    @Body() body: CreateOrderWithPromotionsDto,
  ) {
    return this.createOrderService.createOrderWithPromotion(user, body);
  }

  @Post('create-with-promotions-and-barcodes')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderWithPromotionsAndBarcodesDto })
  createOrderWithPromotionBarcodes(
  @GetUser() user: GetUserDto,
    @Body() body: CreateOrderWithPromotionsAndBarcodesDto,
  ) {
    return this.createOrderService.createOrderWithPromotionBarcodes(user, body);
  }

  @Post('duplication/:id')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderDto })
  duplicateOrder(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const { platformId } = user;
    return this.orderService.duplicateOrder(platformId, id, user);
  }

  @Get('payment/:id')
  @Permissions([Permission.GET_ORDER])
  @AuthClaims()
  getListOrderPaymentsByOrderId(
  @GetUser() user: GetUserDto,
    @Param('id') id: number,
  ) {
    return this.orderService.getListOrderPaymentsByOrderId(
      user.platformId,
      id,
    );
  }

  @Patch('payment/:id')
  @Permissions([Permission.UPDATE_ORDER])
  @AuthClaims()
  updateOrderPayment(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() body: UpdateOrderPaymentDto,
  ) {
    return this.updateOrderPaymentService.updateOrderPayment(id, user, body);
  }

  @Patch('payment-method/:id')
  @Permissions([Permission.UPDATE_ORDER])
  @AuthClaims()
  @ApiBody({ type: ChangePaymentMethodAndCashierDto })
  changePaymentMethodInOrderPayment(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() body: ChangePaymentMethodAndCashierDto,
  ) {
    return this.updateOrderPaymentService.changePaymentMethodInOrderPayment(user, id, body);
  }

  @Patch('cashier/:id')
  @Permissions([Permission.UPDATE_CASHIER])
  @AuthClaims()
  updateCashier(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() body: UpdateCashierDto,
  ) {
    return this.updateOrderPaymentService.updateCashier(user.platformId, id, body);
  }

  @Patch('status-cancel/:id')
  @Permissions([Permission.UPDATE_ORDER])
  @AuthClaims()
  cancelOrder(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const { platformId } = user;
    return this.cancelOrderService.cancelOrder(platformId, id);
  }

  @Get('/by-reference-code/:referenceCode')
  @Permissions([Permission.GET_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderDto })
  getOrderDetailByReferenceCode(
  @GetUser() user: GetUserDto,
    @Param('referenceCode') referenceCode: string,
  ) {
    const { platformId } = user;
    return this.orderService.getOrderByReferenceCode(platformId, referenceCode);
  }

  @Get('/all-by-customer-id/:customerId')
  @Permissions([Permission.GET_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderDto })
  findAllOrdersByCustomerId(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
    @Query() filter: FilterOrderDto,

  ) {
    const { platformId } = user;
    return this.orderService.findAllOrdersByCustomerId(platformId, customerId, filter);
  }

  @Get('for-outpatient/:customerId')
  @Permissions([Permission.GET_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderDto })
  getOrderForOutpatient(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
  ) {
    const { platformId } = user;
    return this.orderService.getOrderForOutpatient(platformId, customerId);
  }

  @Get(':id')
  @Permissions([Permission.GET_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderDto })
  getOrderDetail(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const { platformId } = user;
    return this.getOrderByIdService.getOrderById(platformId, id);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_ORDER])
  @AuthClaims()
  updateOrder(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderDto,
  ) {
    const { platformId } = user;
    return this.updateOrderService.updateOrder(platformId, id, body);
  }

  @Patch('update-with-barcodes/:id')
  @Permissions([Permission.UPDATE_ORDER])
  @AuthClaims()
  updateOrderWithBarcodes(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderWithBarcodesDto,
  ) {
    const { platformId } = user;
    return this.updateOrderService.updateOrderWithBarcodes(platformId, id, body);
  }

  @Patch('update-with-promotions/:id')
  @Permissions([Permission.UPDATE_ORDER])
  @AuthClaims()
  updateOrderWithPromotions(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderWithPromotionsDto,
  ) {
    const { platformId } = user;
    return this.updateOrderService.updateOrderWithPromotions(platformId, id, body);
  }

  @Patch('update-with-promotions-and-barcodes/:id')
  @Permissions([Permission.UPDATE_ORDER])
  @AuthClaims()
  updateOrderWithPromotionsAndBarcodes(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderWithPromotionsAndBarcodesDto,
  ) {
    const { platformId } = user;
    return this.updateOrderService.updateOrderWithPromotionsAndBarcodes(platformId, id, body);
  }

  @Patch('consultor/:id')
  @Permissions([Permission.UPDATE_CONSULTOR])
  @ApiBody({ type: [UpdateConsultorDto] })
  @AuthClaims()
  updateConsultor(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateConsultorDto[],
  ) {
    return this.updateOrderService.updateConsultor(user.platformId, id, data);
  }

  @Get('reference-order/:referenceCode')
  @Permissions([Permission.GET_ORDER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateOrderDto })
  getReferenceOrder(
  @GetUser() user: GetUserDto,
    @Param('referenceCode') referenceCode: string,
  ) {
    const { platformId } = user;
    return this.orderService.findReferenceOrder(platformId, referenceCode);
  }

  @Post('test-missing-service-wallets-lark')
  @Permissions([Permission.UPDATE_ORDER])
  @AuthClaims()
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        orderId: { type: 'number' },
        orderCode: { type: 'string' },
        customerId: { type: 'number' },
        customerName: { type: 'string' },
        missingSingleProducts: { type: 'array', items: { type: 'number' } },
        missingCombos: { type: 'array', items: { type: 'number' } },
        existingSingleProductIds: { type: 'array', items: { type: 'number' } },
        existingComboIds: { type: 'array', items: { type: 'number' } },
      },
    },
  })
  testSendMissingServiceWalletsNotificationToLark(
  @GetUser() user: GetUserDto,
    @Body() body: {
      orderId: number;
      orderCode: string;
      customerId: number;
      customerName: string;
      missingSingleProducts: number[];
      missingCombos: number[];
      existingSingleProductIds: number[];
      existingComboIds: number[];
    },
  ) {
    return this.orderService.testSendMissingServiceWalletsNotificationToLark({
      ...body,
      platformId: user.platformId,
    });
  }
}
