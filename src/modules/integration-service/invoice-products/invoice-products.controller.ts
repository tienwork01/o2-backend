import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Body,
  Controller, Get, Param, ParseIntPipe, Patch, Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { SseHeader } from '@n-decorators/sse-decorator';
import { Response } from 'express';
import { from } from 'rxjs';
import { FilterInvoiceProductDto } from './dto/filter-invoice-product.dto';
import { InvoiceProductsService } from './invoice-products.service';
import { UpdateInvoiceProductDto } from './dto/update-invoice-product.dto';

@Controller('invoice-products')
@ApiTags('Invoice Products')
export class InvoiceProductsController {
  constructor(
    private readonly invoiceProductsService: InvoiceProductsService,
    private readonly streamingService: StreamingService,

  ) { }

  @Get()
  @Permissions([Permission.GET_INVOICE_PRODUCTS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterInvoiceProductDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    return this.invoiceProductsService.findAll(user.platformId, filter, page, pageSize);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_INVOICE_PRODUCTS])
  @AuthClaims()
  export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterInvoiceProductDto,
  ) {
    const createFetchFunc = (offset: number) => from(this.invoiceProductsService.export(user.platformId, filter, 10, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, 10);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_INVOICE_PRODUCT])
  @AuthClaims()
  update(@Param('id', ParseIntPipe) id: number, @GetUser() user: GetUserDto, @Body() data: UpdateInvoiceProductDto) {
    return this.invoiceProductsService.updateShouldBeSentToMisa(user, id, data.shouldBeSentToMisa);
  }
}
