import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BarcodesService } from './barcodes.service';
import { CreateBarcodeDto } from './dtos/create-barcode.dto';
import { UpdateBarcodeDto } from './dtos/update-barcode.dto';
import { FilterBarcodeDto } from './dtos/filter-barcode.dto';

@Controller('barcodes')
@ApiTags('Barcodes')
export class BarcodesController {
  constructor(private readonly barcodesService: BarcodesService) { }

  @Get()
  @Permissions([Permission.GET_BARCODES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterBarcodeDto,
  ) {
    return this.barcodesService.findAll(user.platformId, filter);
  }

  @Get('/export')
  @Permissions([Permission.EXPORT_BARCODES])
  @AuthClaims()
  export(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterBarcodeDto,
  ) {
    return this.barcodesService.export(user.platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_BARCODE])
  @AuthClaims()
  findOneById(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.barcodesService.findOneById(user.platformId, id);
  }

  @Post()
  @Permissions([Permission.CREATE_BARCODE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() body: CreateBarcodeDto,
  ) {
    const platformId = user?.platformId;
    return this.barcodesService.createBarCode(platformId, body);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_BARCODE])
  @AuthClaims()
  cancel(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateBarcodeDto,
  ) {
    const platformId = user?.platformId;
    return this.barcodesService.updateBarCode(platformId, id, body);
  }
}
