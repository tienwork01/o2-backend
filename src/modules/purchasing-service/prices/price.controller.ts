import { COMMON_CONSTANT, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { GetUserDto } from '@n-dtos';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { from } from 'rxjs';
import { CreatePriceDto, ImportPriceDto } from './dtos/create-price.dto';
import { FilterPriceDto } from './dtos/filter-price.dto';
import { TogglePriceDto } from './dtos/toggle-price.dto';
import { PriceService } from './price.service';

@Controller('purchasing-prices')
@ApiTags('Purchasing Prices')
export class PriceController {
  constructor(
    private readonly priceService: PriceService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get()
  @Permissions([Permission.GET_PURCHASING_PRICES])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() query: FilterPriceDto,
  ) {
    return this.priceService.findAll(user.platformId, query);
  }

  @Post()
  @Permissions([Permission.CREATE_PURCHASING_PRICE])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreatePriceDto,
  ) {
    return this.priceService.create(
      user.platformId,
      {
        creatorId: user.id,
        creatorName: user.name,
        creatorPhone: user.phone,
        creatorTitleIds: user.titleIds,
      },
      data,
    );
  }

  @Patch('toggle-active')
  @Permissions([Permission.UPDATE_PRODUCT_PRICE])
  @AuthClaims()
  toggleActive(
  @GetUser() user: GetUserDto,
    @Body() togglePriceDto: TogglePriceDto,
  ) {
    return this.priceService.toggleActive(
      user.platformId,
      togglePriceDto.ids,
      togglePriceDto.isActive,
      togglePriceDto.mode,
    );
  }

  @Post('import')
  @Permissions([Permission.CREATE_PURCHASING_PRICE])
  @AuthClaims()
  @ApiBody({ type: [ImportPriceDto], isArray: true })
  async import(
  @GetUser() user: GetUserDto,
    @Body() importPriceDto: ImportPriceDto[],
  ) {
    return this.priceService.createMany(
      user.platformId,
      {
        creatorId: user.id,
        creatorName: user.name,
        creatorPhone: user.phone,
        creatorTitleIds: user.titleIds,
      },
      importPriceDto,
    );
  }

  @Get('template')
  @Permissions([Permission.GET_PURCHASING_PRICES])
  @AuthClaims()
  getTemplate(
  @GetUser() user: GetUserDto,
  ) {
    return this.priceService.getForTemplate(
      user?.platformId,
    );
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.GET_PURCHASING_PRICES])
  @AuthClaims()
  async export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterPriceDto,
  ) {
    const platformId = user?.platformId;
    const hasPermissionBranchIds = user?.branchIds;
    if (!Array.isArray(hasPermissionBranchIds) || hasPermissionBranchIds.length === 0) {
      return [];
    }

    const createFetchFunc = (offset: number) => from(this.priceService.export(platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('applicable')
  @Permissions([Permission.GET_PURCHASING_PRICES])
  @AuthClaims()
  async findApplicablePrice(
  @GetUser() user: GetUserDto,
    @Query() query: FilterPriceDto,
  ) {
    return this.priceService.findApplicablePrice(user.platformId, query);
  }
}
