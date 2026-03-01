import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { AcneLocationService } from './acne-location.service';
import { CreateAcneLocationDto } from './dto/create-acne-location.dto';
import { FilterAcneLocationDto } from './dto/filter-acne-location';
import { UpdateAcneLocationDto } from './dto/update-acne-location.dto';

@Controller('acne-location')
@ApiTags('Acne Location')
export class AcneLocationController {
  constructor(private readonly acneLocationService: AcneLocationService) { }

  @Get()
  @Permissions([Permission.GET_ACNE_LOCATIONS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter: FilterAcneLocationDto,
  ) {
    return this.acneLocationService.findAll(user.platformId, filter);
  }

  @Post()
  @Permissions([Permission.CREATE_ACNE_LOCATION])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateAcneLocationDto,
  ) {
    return this.acneLocationService.create(user.platformId, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_ACNE_LOCATION])
  @AuthClaims()
  async update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateAcneLocationDto,
  ) {
    return this.acneLocationService.update(user.platformId, id, data);
  }

  @Get(':id')
  @Permissions([Permission.GET_ACNE_LOCATION])
  @AuthClaims()
  async findOne(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.acneLocationService.findById(user.platformId, id);
  }
}
