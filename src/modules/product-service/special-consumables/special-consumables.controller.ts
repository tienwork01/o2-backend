import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterSpecialConsumablesDto } from './dto/filter-special-consumables.dto';
import { CreateSpecialConsumableDto } from './dto/create-special-consumable.dto';
import { SpecialConsumablesService } from './special-consumables.service';
import { ToggleSpecialConsumableStatusDto } from './dto/toggle-special-consumable-status.dto';

@Controller('special-consumables')
@ApiTags('Special Consumables')
export class SpecialConsumablesController {
  constructor(private readonly specialConsumablesService: SpecialConsumablesService) { }

  @Get()
  @Permissions([Permission.GET_SPECIAL_CONSUMABLES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterSpecialConsumablesDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    return this.specialConsumablesService.findAll(
      user.platformId,
      {
        ...filter,
        page,
        pageSize,
      },
    );
  }

  @Post()
  @Permissions([Permission.CREATE_SPECIAL_CONSUMABLE])
  @AuthClaims()
  create(@GetUser() user: GetUserDto, @Body() data: CreateSpecialConsumableDto) {
    return this.specialConsumablesService.create(user.platformId, data);
  }

  @Get(':id')
  @Permissions([Permission.UPDATE_SPECIAL_CONSUMABLE])
  @AuthClaims()
  getById(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number) {
    return this.specialConsumablesService.getById(user.platformId, id);
  }

  @Put(':id')
  @Permissions([Permission.UPDATE_SPECIAL_CONSUMABLE])
  @AuthClaims()
  update(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number, @Body() data: CreateSpecialConsumableDto) {
    return this.specialConsumablesService.update(user.platformId, id, data);
  }

  @Patch(':id/status')
  @Permissions([Permission.UPDATE_SPECIAL_CONSUMABLE])
  @AuthClaims()
  toggleStatus(@GetUser() user: GetUserDto, @Param('id', ParseIntPipe) id: number, @Body() data: ToggleSpecialConsumableStatusDto) {
    return this.specialConsumablesService.toggleStatus(user.platformId, id, data.isActive);
  }
}
