import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { AmbassadorService } from './ambassador.service';
import { CreateAmbassadorDto } from './dtos/create-ambassador.dto';
import { PromotionService } from '../promotions/promotion.service';
import { FindAmbassadorVoucherDto } from './dto/find-ambassador-voucher.dto';

@Controller('ambassadors')
@ApiTags('Ambassadors')
export class AmbassadorController {
  constructor(
    private readonly ambassadorService: AmbassadorService,
    private readonly promotionService: PromotionService,
  ) { }

  @Post('register')
  createAmbassador(
  @Body() data: CreateAmbassadorDto,
  ) {
    return this.ambassadorService.create(data);
  }

  @Get(':customerId')
  getPromotionByCustomerId(@Param('customerId', ParseIntPipe) customerId: number) {
    return this.ambassadorService.getVoucherByCustomerId(customerId);
  }

  @Post('find-for-order')
  @Permissions([Permission.CREATE_ORDER])
  @AuthClaims()
  getListPromotionsForOrder(@GetUser() user: GetUserDto, @Body() body: FindAmbassadorVoucherDto) {
    return this.ambassadorService.findAmbassadorVoucherForOrder(user, body);
  }
}
