import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Controller,
  Get,
  Query,
  Post,
  Body,
  Patch,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterConsumableTypeDto } from './dto/filter-consumable-types.dto';
import { UpdateConsumableTypeDto } from './dto/update-consumable-type.dto';
import { ConsumableTypesService } from './consumable-types.service';
import { CreateConsumableTypeDto } from './dto/create-consumable-type.dto';

@Controller('consumable-types')
@ApiTags('Consumable Types')
export class ConsumableTypesController {
  constructor(private readonly consumableTypesService: ConsumableTypesService) { }

  @Get()
  @Permissions([Permission.GET_CONSUMABLE_TYPES])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterConsumableTypeDto,
  ) {
    return this.consumableTypesService.findAll(
      user.platformId,
      filter,
    );
  }

  @Get('paginated')
  @Permissions([Permission.GET_CONSUMABLE_TYPES])
  @AuthClaims()
  findPaginated(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterConsumableTypeDto,
    @Query() { page, pageSize }: PaginationParamsDto,
  ) {
    return this.consumableTypesService.findPaginated(
      user.platformId,
      {
        ...filter,
        page,
        pageSize,
      },
    );
  }

  @Post()
  @Permissions([Permission.CREATE_CONSUMABLE_TYPE])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() createConsumableTypeDto: CreateConsumableTypeDto,
  ) {
    return this.consumableTypesService.create(user.platformId, createConsumableTypeDto);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_CONSUMABLE_TYPE])
  @AuthClaims()
  update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateConsumableTypeDto: UpdateConsumableTypeDto,
  ) {
    return this.consumableTypesService.update(user.platformId, id, updateConsumableTypeDto);
  }
}
