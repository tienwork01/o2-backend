import { COMMON_CONSTANT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { from } from 'rxjs';
import { ApproveInvoicesDto } from './dtos/approve-invoices.dto';
import { FilterElectronicInvoicesDto } from './dtos/filter-electronic-invoices.dto';
import { SendInvoicesToMisaDto } from './dtos/send-invoices-to-misa.dto';
import { UpdateElectronicInvoiceDto } from './dtos/update-electronic-invoices.dto';
import { ElectronicInvoicesService } from './electronic-invoices.service';

@Controller('electronic-invoices')
@ApiTags('electronic-invoices')
export class ElectronicInvoicesController {
  constructor(
    private readonly electronicInvoicesService: ElectronicInvoicesService,
    private readonly streamingService: StreamingService,
  ) {}

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_ELECTRONIC_INVOICES])
  @AuthClaims()
  async export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterElectronicInvoicesDto,
  ) {
    const platformId = user?.platformId;
    const hasPermissionBranchIds = user?.branchIds;
    if (!Array.isArray(hasPermissionBranchIds) || hasPermissionBranchIds.length === 0) {
      return [];
    }

    const createFetchFunc = (offset: number) => from(this.electronicInvoicesService.export(platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get()
  @Permissions([Permission.GET_ALL_ELECTRONIC_INVOICES])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() query: FilterElectronicInvoicesDto,
  ) {
    return this.electronicInvoicesService.findAll(user.platformId, query);
  }

  @Get(':id')
  @Permissions([Permission.GET_ELECTRONIC_INVOICE])
  @AuthClaims()
  async findOne(@GetUser() user: GetUserDto, @Param('id') id: number) {
    return this.electronicInvoicesService.findOne(user.platformId, id);
  }

  @Patch('approve-invoices')
  @AuthClaims()
  @Permissions([Permission.VERIFY_ELECTRONIC_INVOICE])
  approveInvoices(
  @GetUser() user: GetUserDto,
    @Body() body: ApproveInvoicesDto,
  ) {
    return this.electronicInvoicesService.approveInvoices(body);
  }

  @Post('send-invoices-to-misa')
  @AuthClaims()
  @Permissions([Permission.SEND_ELECTRONIC_INVOICE])
  sendInvoicesToMisa(
  @GetUser() user: GetUserDto,
    @Body() body: SendInvoicesToMisaDto,
  ) {
    return this.electronicInvoicesService.sendInvoicesToMisa(user.platformId, body, user);
  }

  @Patch(':id')
  @AuthClaims()
  update(@GetUser() user: GetUserDto, @Param('id') id: number, @Body() body: UpdateElectronicInvoiceDto) {
    return this.electronicInvoicesService.update(user, id, body);
  }
}
