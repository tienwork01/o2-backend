import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { GetUserDto } from '@n-dtos';
import { PromotionsForOrderService } from './promotions/promotions-for-order.service';
import { ApplyPromotionsForOrderDto, FindPromotionsForOrderDto } from './promotions/dtos/find-promotions-in-create-order.dto';
import { UpdateSpentAmountInPromotionsDto } from './promotions/dtos/update-promotion.dto';
import { PromotionService } from './promotions/promotion.service';
import { AmbassadorService } from './ambassadors/ambassador.service';

@Controller()
export class PromotionServiceGrpcController {
  constructor(
    private readonly promotionsForOrderService: PromotionsForOrderService,
    private readonly promotionService: PromotionService,
    private readonly ambassadorService: AmbassadorService,
  ) { }

  @GrpcMethod('PromotionServices', 'getListPromotionsForOrder')
  async getListPromotionsForOrder(data: { creatorUser: GetUserDto, filter: FindPromotionsForOrderDto }) {
    const { creatorUser, filter } = data;

    const result = await this.promotionsForOrderService.getListPromotionsForOrder(creatorUser, filter);
    return {
      promotionsForOrder: result,
    };
  }

  @GrpcMethod('PromotionServices', 'applyPromotionsInCreateOrder')
  async applyPromotionsInCreateOrder(data: { creatorUser: GetUserDto, filter: ApplyPromotionsForOrderDto }) {
    const { creatorUser, filter } = data;
    const result = await this.promotionsForOrderService.applyPromotionsForOrder(creatorUser, filter);
    return result;
  }

  @GrpcMethod('PromotionServices', 'updateSpentAmountInPromotions')
  async updateSpentAmountInPromotions(data: { creatorUser: GetUserDto, promotions: UpdateSpentAmountInPromotionsDto[] }) {
    const { creatorUser, promotions } = data;
    const result = await this.promotionService.updateSpentAmountInPromotions(creatorUser.platformId, promotions);
    return {
      updatedPromotionIds: result?.map((promotion) => promotion.id),
    };
  }

  @GrpcMethod('PromotionServices', 'getListPromotionsByIds')
  async getListPromotionsByIds(data: { platformId: number, ids: number[] }) {
    const { platformId, ids } = data;
    const result = await this.promotionService.getListPromotionsByIds(platformId, ids);
    return {
      promotions: result,
    };
  }

  @GrpcMethod('PromotionServices', 'createAmbassadorVoucherUsage')
  async createAmbassadorVoucherUsage(data: { platformId: number, voucherId: number, customerId: number, customerName: string, customerPhone: string }) {
    const {
      platformId, voucherId, customerId, customerName, customerPhone,
    } = data;
    await this.ambassadorService.createAmbassadorVoucherUsage(platformId, voucherId, customerId, customerName, customerPhone);
    return {
      result: 'Success',
    };
  }

  @GrpcMethod('PromotionServices', 'deleteAmbassadorVoucherUsage')
  async deleteAmbassadorVoucherUsage(data: { platformId: number, voucherId: number, customerId: number }) {
    const { platformId, voucherId, customerId } = data;
    await this.ambassadorService.deleteAmbassadorVoucherUsage(platformId, voucherId, customerId);
    return {
      result: 'Success',
    };
  }

  @GrpcMethod('PromotionServices', 'findVoucherById')
  async findVoucherById(data: { platformId: number, voucherId: number }) {
    const { platformId, voucherId } = data;
    const result = await this.promotionService.findVoucherById(platformId, voucherId);
    return {
      voucher: result,
    };
  }

  @GrpcMethod('PromotionServices', 'updateVoucherStatus')
  async updateVoucherStatus(data: { platformId: number, voucherIds: number[], status: boolean }) {
    const { platformId, voucherIds, status } = data;
    await this.promotionService.updateVoucherStatus(platformId, voucherIds, status);
    return {
      result: 'Success',
    };
  }

  @GrpcMethod('PromotionServices', 'updateVoucherExpiration')
  async updateVoucherExpiration(data: { platformId: number, voucherIds: number[], date: string }) {
    const { platformId, voucherIds, date } = data;
    if (!voucherIds || voucherIds?.length === 0) {
      return {
        result: 'Success',
      };
    }
    await this.promotionService.updateVoucherExpiration(platformId, voucherIds, date);
    return {
      result: 'Success',
    };
  }
}
