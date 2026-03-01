import { COMMON_CONSTANT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { GetUserDto } from '@n-dtos';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import {
  Controller, Get, Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { from } from 'rxjs';
import { FilterLoyaltyPointTransactionDto } from './dtos/filter-loyalty-point-transactions.dto';
import { LoyaltyPointTransactionsService } from './loyalty-point-transactions.service';

@Controller('loyalty-point-transactions')
@ApiTags('Loyalty Point Transaction')
export class LoyaltyPointTransactionsController {
  constructor(
    private readonly loyaltyPointTransactionService: LoyaltyPointTransactionsService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get()
  @Permissions([Permission.GET_CUSTOMER_LOYALTY_POINT_TRANSACTIONS])
  @AuthClaims()
  async getListLoyaltyPointTransaction(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterLoyaltyPointTransactionDto,
  ) {
    const platformId = user?.platformId;
    return this.loyaltyPointTransactionService.getListLoyaltyPointTransactions(platformId, filter);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.GET_CUSTOMER_LOYALTY_POINT_TRANSACTIONS])
  @AuthClaims()
  async exportLoyaltyPointTransactions(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterLoyaltyPointTransactionDto,
  ) {
    const platformId = user?.platformId;
    const createFetchFunc = (offset: number) => from(this.loyaltyPointTransactionService.export(platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }
}
