import {
  Body,
  Controller,
  Get, Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { CommissionService } from './commissions.service';
import { CreateCommissionDto, ImportCommissionDto } from './dto/create-commission.dto';
import { FilterCommissionDto } from './dto/filter-commission.dto';
import { ToggleCommissionDto } from './dto/toggle-commission.dto';

@Controller('product-commissions')
@ApiTags('Product Commissions')
export class CommissionController {
  constructor(private readonly commissionService: CommissionService) { }

  @Post()
  @Permissions([Permission.CREATE_COMMISSION])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() createCommissionDto: CreateCommissionDto,
  ) {
    return this.commissionService.create(
      user.platformId,
      {
        ...createCommissionDto,
        creatorId: user.id,
        creatorName: user.name,
      },
    );
  }

  @Get()
  @Permissions([Permission.GET_COMMISSIONS])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterCommissionDto,
  ) {
    return this.commissionService.findAll(user.platformId, filter);
  }

  @Patch(':id/toggleActive')
  @Permissions([Permission.UPDATE_COMMISSION])
  @AuthClaims()
  async toggleActive(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ToggleCommissionDto,
  ) {
    const result = await this.commissionService.toggleActive(
      user.platformId,
      id,
      dto.isActive,
      dto.mode,
    );

    return result;
  }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateCommissionDto: UpdateCommissionDto) {
  //   return this.commissionService.update(+id, updateCommissionDto);
  // }

  @Get('export')
  @Permissions([Permission.EXPORT_COMMISSIONS])
  @AuthClaims()
  export(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterCommissionDto,
  ) {
    delete filter.page;
    delete filter.pageSize;
    return this.commissionService.export(
      user.platformId,
      filter,
    );
  }

  @Post('import')
  @Permissions([Permission.CREATE_COMMISSION])
  @AuthClaims()
  @ApiBody({ type: [ImportCommissionDto] })
  import(
  @GetUser() user: GetUserDto,
    @Body() createCommissionDto: ImportCommissionDto[],
  ) {
    return this.commissionService.createMany(
      user.platformId,
      {
        creatorId: user.id,
        creatorName: user.name,
      },
      createCommissionDto,
    );
  }

  @Get('template')
  @Permissions([Permission.EXPORT_COMMISSIONS])
  @AuthClaims()
  getTemplate(
  @GetUser() user: GetUserDto,
  ) {
    return this.commissionService.getForTemplate(
      user?.platformId,
    );
  }

  @Get(':id')
  @Permissions([Permission.GET_COMMISSION])
  @AuthClaims()
  findOne(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number) {
    return this.commissionService.findOne(user.platformId, id);
  }
}
