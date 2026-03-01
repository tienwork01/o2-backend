import {
  Body, Controller, Get, Param, Patch, Post,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { GetUser, Permissions, AuthClaims } from '@n-decorators';
import { Permission } from '@n-constants';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { ApplyPromotionsForOrderDto, FindPromotionsForOrderDto } from './dtos/find-promotions-in-create-order.dto';
import { PromotionsForOrderService } from './promotions-for-order.service';
import { Controller as Api } from './dtos/controller.dto';
import { PromotionService } from './promotion.service';
import { UpdatePromotionDto } from './dtos/update-promotion.dto';
import { FilterPromotionDto } from './dtos/filter-promotion.dto';
import { CreateDraftPromotionDto } from './dtos/create-draft-promotion.dto';
import { ImportCustomerIdConditionsDto } from '../customer-id-conditions/dtos/import-customer-id-conditions.dto';
import { CustomerIdConditionsService } from '../customer-id-conditions/customer-id-conditions.service';
import { FilterCustomerIdConditionDto } from '../customer-id-conditions/dtos/filter-customer-id-condition';
import { ProductIdConditionsService } from '../product-id-conditions/product-id-conditions.service';
import { ImportProductIdConditionsDto } from '../product-id-conditions/dtos/import-product-id-conditions.dto';
import { FilterProductIdConditionDto } from '../product-id-conditions/dtos/filter-product-id-condition';

@Controller('promotions')
@ApiTags('Promotions')
export class PromotionController {
  constructor(
    private readonly promotionService: PromotionService,
    private readonly customerIdConditionsService: CustomerIdConditionsService,
    private readonly productIdConditionsService: ProductIdConditionsService,
    private readonly promotionsForOrderService: PromotionsForOrderService,
  ) { }

  @Get()
  @Permissions([Permission.GET_PROMOTION])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterPromotionDto,
  ) {
    const platformId = user?.platformId;
    return this.promotionService.findAll(platformId, filter);
  }

  @Post('')
  @Permissions([Permission.CREATE_PROMOTION])
  @AuthClaims()
  createDraftPromotion(
  @GetUser() user: GetUserDto,
    @Body() data: CreateDraftPromotionDto,
  ) {
    return this.promotionService.createDraftPromotion(user?.platformId, data);
  }

  @Get(':id')
  @Permissions([Permission.GET_PROMOTION])
  @AuthClaims()
  getPromotion(
  @GetUser() user: GetUserDto,
    @Param('id') id: number,
  ) {
    return this.promotionService.findPromotionById(user?.platformId, id);
  }

  @Patch('cancel/:id')
  @Permissions([Permission.UPDATE_PROMOTION])
  @AuthClaims()
  cancelPromotion(
  @GetUser() user: GetUserDto,
    @Param('id') id: number,
  ) {
    return this.promotionService.cancelPromotion(user?.platformId, id);
  }

  @Get(':id/orders')
  // @Permissions([Permission.GET_PROMOTION_ORDERS])
  @AuthClaims()
  getPromotionOrders(
  @GetUser() user: GetUserDto,
    @Param('id') id: number,
    @Query() filter: PaginationParamsDto,
  ) {
    return this.promotionService.findPromotionOrders(user?.platformId, id, filter);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_PROMOTION])
  @AuthClaims()
  updatePromotion(
  @GetUser() user: GetUserDto,
    @Param('id') id: number,
    @Body() data: UpdatePromotionDto,
  ) {
    return this.promotionService.updatePromotion(user, id, data);
  }

  @Post('find-promotions-for-order')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  getListPromotionsForOrder(@GetUser() user: GetUserDto, @Body() body: FindPromotionsForOrderDto) {
    return this.promotionsForOrderService.getListPromotionsForOrder(user, body);
  }

  @Post('apply-promotions-for-order')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  applyPromotionsInCreateOrder(@GetUser() user: GetUserDto, @Body() body: ApplyPromotionsForOrderDto) {
    return this.promotionsForOrderService.applyPromotionsForOrder(user, body);
  }

  @Post('autofill-promotions-for-order')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  autofillPromotionsInCreateOrder(@GetUser() user: GetUserDto, @Body() body: FindPromotionsForOrderDto) {
    return this.promotionsForOrderService.autofillPromotionsForOrder(user, body);
  }

  @Get(':promotionId/benefits')
  @Permissions([Permission.GET_PROMOTION])
  @AuthClaims()
  getPromotionBenefits(
    @GetUser() user: GetUserDto,
      @Query() { page, pageSize, productId }: Api.GetPromotionBenefitsParams,
      @Param('promotionId', ParseIntPipe) promotionId: number,
  ) : Promise<Api.GetPromotionBenefitsData> {
    return this.promotionService.getPromotionBenefits({
      platformId: user.platformId,
      promotionId,
      page,
      pageSize,
      productId,
    });
  }

  @Post(':promotionId/benefits/import-items-quantity-discount')
  @Permissions([Permission.CREATE_PROMOTION])
  @AuthClaims()
  importItemsQuantityDiscountBenefits(
  @GetUser() user: GetUserDto,
    @Param('promotionId', ParseIntPipe) promotionId: number,
    @Body() payload: Api.ImportPromotionBenefitDataItemsQuantityDiscountRequest,
  ) {
    return this.promotionService.importItemsQuantityDiscountPromotionBenefits({
      platformId: user.platformId,
      promotionId,
      items: payload.items,
    });
  }

  @Get('template/import-product-quantity-promotion')
  @Permissions([Permission.GET_PROMOTION])
  @AuthClaims()
  getTemplateImportItemsQuantityDiscount() {
    return this.promotionService.getTemplateImportItemsQuantityDiscount();
  }

  @Get(':promotionId/customer-id-condition')
  @Permissions([Permission.GET_PROMOTION])
  @AuthClaims()
  findCustomerIdConditions(
  @GetUser() user: GetUserDto,
    @Param('promotionId', ParseIntPipe) promotionId: number,
    @Query() { customerId, page, pageSize }: FilterCustomerIdConditionDto,
  ) {
    return this.customerIdConditionsService.findCustomerIdConditions(user?.platformId, promotionId, customerId, page, pageSize);
  }

  @Get(':promotionId/product-id-condition')
  @Permissions([Permission.GET_PROMOTION])
  @AuthClaims()
  findProductIdConditions(
  @GetUser() user: GetUserDto,
    @Param('promotionId', ParseIntPipe) promotionId: number,
    @Query() { productId, page, pageSize }: FilterProductIdConditionDto,
  ) {
    return this.productIdConditionsService.findProductIdConditions(user?.platformId, promotionId, productId, page, pageSize);
  }

  @Get('template/import-customer-id-condition')
  @Permissions([Permission.UPDATE_PROMOTION])
  @AuthClaims()
  getTemplateImportCustomerIdCondition() {
    return this.customerIdConditionsService.getTemplateImportCustomerIdCondition();
  }

  @Post(':promotionId/import-customer-id-condition')
  @Permissions([Permission.UPDATE_PROMOTION])
  @ApiBody({ type: ImportCustomerIdConditionsDto, isArray: true })
  @AuthClaims()
  importCustomerIdConditions(
  @GetUser() user: GetUserDto,
    @Param('promotionId') promotionId: number,
    @Body() data: ImportCustomerIdConditionsDto[],
  ) {
    return this.customerIdConditionsService.createMany(user, promotionId, data);
  }

  @Get('template/import-product-id-condition')
  @Permissions([Permission.UPDATE_PROMOTION])
  @AuthClaims()
  getTemplateImportProductIdCondition() {
    return this.productIdConditionsService.getTemplateImportProductIdCondition();
  }

  @Post(':promotionId/import-product-id-condition')
  @Permissions([Permission.UPDATE_PROMOTION])
  @ApiBody({ type: ImportProductIdConditionsDto, isArray: true })
  @AuthClaims()
  importProductIdConditions(
  @GetUser() user: GetUserDto,
    @Param('promotionId') promotionId: number,
    @Body() data: ImportProductIdConditionsDto[],
  ) {
    return this.productIdConditionsService.createMany(user, promotionId, data);
  }

  @Get('list/:promotionIds')
  @Permissions([Permission.GET_PROMOTION])
  @AuthClaims()
  async getPromotionsByIds(
    @GetUser() user: GetUserDto,
    @Param('promotionIds') promotionIds: string,
  ) {
    const platformId = user?.platformId;
    const ids = promotionIds.split(',').map((id) => parseInt(id, 10));
    return await this.promotionService.getPromotionsByIds(platformId, ids);
  }
}
