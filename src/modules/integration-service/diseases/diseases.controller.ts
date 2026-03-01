import {
  Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { FilterDiseasesDto } from './dtos/filter-diseases.dto';
import { DiseasesService } from './diseases.service';
import { CreateDiseasesDto } from './dtos/create-diseases.dto';
import { UpdateDiseasesDto } from './dtos/update-diseases.dto';

@Controller('integrated-diseases')
@ApiTags('Integrated Diseases')
export class DiseasesController {
  constructor(private readonly diseasesService: DiseasesService) {}

  @Get()
  @Permissions([Permission.GET_INTEGRATED_DISEASES])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() query: FilterDiseasesDto,
  ) {
    return this.diseasesService.findAll(user.platformId, query);
  }

  @Post('import')
  @Permissions([Permission.CREATE_INTEGRATED_DISEASE])
  @AuthClaims()
  @ApiBody({ type: [CreateDiseasesDto] })
  import(
  @GetUser() user: GetUserDto,
    @Body() createDiseasesDto: CreateDiseasesDto[],
  ) {
    return this.diseasesService.createMany(user.platformId, createDiseasesDto);
  }

  @Post('sync')
  @Permissions([Permission.CREATE_INTEGRATED_DISEASE])
  @AuthClaims()
  sync(
    @GetUser() user: GetUserDto,
  ) {
    return this.diseasesService.syncListDiseases(user.platformId);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_INTEGRATED_DISEASE])
  @AuthClaims()
  update(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDiseasesDto: UpdateDiseasesDto,
  ) {
    return this.diseasesService.update(user.platformId, id, updateDiseasesDto);
  }
}
