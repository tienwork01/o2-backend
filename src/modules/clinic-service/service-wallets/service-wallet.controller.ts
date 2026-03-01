import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import {
  Body,
  Controller, Delete, Get, Param, ParseIntPipe, Patch, Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FilterServiceWalletDto } from './dto/filter-service-wallet.dto';
import { UpdateServiceWalletAdviceNurseDto, UpdateServiceWalletDoctorNotesDto, UpdateServiceWalletDto } from './dto/update-service-wallet.dto';
import { ServiceWalletService } from './service-wallet.service';

@Controller('service-wallets')
@ApiTags('Service-wallets')
export class ServiceWalletController {
  constructor(private readonly serviceWalletService: ServiceWalletService) { }

  @Get('single')
  @Permissions([Permission.GET_SERVICE_WALLET])
  @AuthClaims()
  findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterServiceWalletDto,
  ) {
    const { platformId } = user;
    return this.serviceWalletService.findSingle(platformId, filter);
  }

  @Get('combo')
  @Permissions([Permission.GET_SERVICE_WALLET])
  @AuthClaims()
  findCombos(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterServiceWalletDto,
  ) {
    const { platformId } = user;
    return this.serviceWalletService.findCombo(platformId, filter);
  }

  @Patch()
  @Permissions([Permission.UPDATE_SERVICE_WALLET])
  @AuthClaims()
  async create(
  @GetUser() user: GetUserDto,
    @Body() data: UpdateServiceWalletDto,
  ) {
    return this.serviceWalletService.updateIsUsable(user?.platformId, data);
  }

  @Delete(':serviceId')
  @Permissions([Permission.DELETE_SERVICE_IN_SERVICE_WALLET])
  @AuthClaims()
  async deleteSingleService(
  @GetUser() user: GetUserDto,
    @Param('serviceId', ParseIntPipe) serviceId: number,
  ) {
    return this.serviceWalletService.deleteSingleService(user?.platformId, serviceId);
  }

  @Patch('advice-nurse/:visitId')
  @Permissions([Permission.UPDATE_FORM_RESPONSE])
  @AuthClaims()
  async updateAdviceNurse(
  @GetUser() user: GetUserDto,
    @Param('visitId', ParseIntPipe) visitId: number,
    @Body() data: UpdateServiceWalletAdviceNurseDto,
  ) {
    return this.serviceWalletService.updateAdviceNurse(user?.platformId, visitId, data);
  }

  @Patch('doctor-notes')
  @Permissions([Permission.UPDATE_PRESCRIPTION])
  @AuthClaims()
  async updateDoctorNotes(
  @GetUser() user: GetUserDto,
    @Body() data: UpdateServiceWalletDoctorNotesDto,
  ) {
    return this.serviceWalletService.updateDoctorNotes(user?.platformId, data);
  }
}
