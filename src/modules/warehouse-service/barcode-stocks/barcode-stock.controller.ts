import {
  Controller, Get,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BarcodeStockService } from './barcode-stock.service';
import { FilterBarcodeStockDto } from './dto/filter-barcode-stock.dto';

@Controller('barcode-stocks')
@ApiTags('Barcode Stocks')
export class BarcodeStockController {
  constructor(private readonly barcodeStockService: BarcodeStockService) { }

  @Get()
  @Permissions([Permission.GET_BARCODE_STOCKS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterBarcodeStockDto,
  ) {
    return this.barcodeStockService.findAll(user.platformId, filter);
  }

  @Get('summary')
  @Permissions([Permission.GET_BARCODE_STOCKS])
  @AuthClaims()
  findSummary(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterBarcodeStockDto,
  ) {
    return this.barcodeStockService.findSummary(user.platformId, filter);
  }
}
