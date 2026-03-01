import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { LoyaltyPointService } from './loyalty-points.service';
import { CreateLoyaltyPointDto, ImportLoyaltyPointDto } from './dto/create-loyalty-point.dto';
import { UpdateLoyaltyPointDto } from './dto/update-loyalty-point.dto';
import { FilterLoyaltyPointDto } from './dto/filter-loyalty-point.dto';
import { FilterLoyaltyPointByProductIdsDto } from './dto/filter-loyalty-point-by-productIds.dto';

@Controller('loyalty-points')
@ApiTags('Loyalty points')
export class LoyaltyPointController {
  constructor(private readonly loyaltyPointService: LoyaltyPointService) { }

  @Get()
  @Permissions([Permission.GET_LOYALTY_POINTS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterLoyaltyPointDto,
  ) {
    return this.loyaltyPointService.findAll(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_LOYALTY_POINT])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() createLoyaltyPointDto: CreateLoyaltyPointDto,
  ) {
    return this.loyaltyPointService.create(
      user.platformId,
      {
        ...createLoyaltyPointDto,
        creatorId: user.id,
        creatorName: user.name,
      },
    );
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_LOYALTY_POINT])
  @AuthClaims()
  toggleActive(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLoyaltyPointDto,
  ) {
    return this.loyaltyPointService.toggleActive(
      user.platformId,
      id,
      dto.isActive,
      dto.mode,
    );
  }

  @Get('export')
  @Permissions([Permission.EXPORT_LOYALTY_POINTS])
  @AuthClaims()
  export(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterLoyaltyPointDto,
  ) {
    delete filter.page;
    delete filter.pageSize;
    return this.loyaltyPointService.export(
      user.platformId,
      filter,
    );
  }

  @Post('import')
  @Permissions([Permission.CREATE_LOYALTY_POINT])
  @AuthClaims()
  @ApiBody({ type: [ImportLoyaltyPointDto] })
  import(
  @GetUser() user: GetUserDto,
    @Body() createLoyaltyPointDto: ImportLoyaltyPointDto[],
  ) {
    return this.loyaltyPointService.createMany(
      user.platformId,
      {
        creatorId: user.id,
        creatorName: user.name,
      },
      createLoyaltyPointDto,
    );
  }

  @Get('template')
  @Permissions([Permission.EXPORT_LOYALTY_POINTS])
  @AuthClaims()
  getTemplate(
  @GetUser() user: GetUserDto,
  ) {
    return this.loyaltyPointService.getForTemplate(
      user?.platformId,
    );
  }

  @Get('by-product-ids')
  @Permissions([Permission.GET_LOYALTY_POINTS])
  @AuthClaims()
  @ApiBody({ type: [ImportLoyaltyPointDto] })
  findByProductIds(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterLoyaltyPointByProductIdsDto,
  ) {
    return this.loyaltyPointService.findByProductIds(user.platformId, filter);
  }

  @Get(':id')
  @Permissions([Permission.GET_LOYALTY_POINT])
  @AuthClaims()
  findOne(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number) {
    return this.loyaltyPointService.findOne(user.platformId, id);
  }
}
