import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';

import { Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos';
import { PermissionGuard } from '@n-guards/permission.guard';
import { ProductGroup } from '@prisma/client';
import { CreatePrescriptionDto } from './dto/create-prescriptions.dto';
import { UpdatePrescriptionByVisitIdDto } from './dto/update-prescriptions.dto';
import { PrescriptionsService } from './prescriptions.service';

@Controller('prescriptions')
@ApiTags('Prescriptions')
export class PrescriptionsController {
  constructor(
    private readonly prescriptionsService: PrescriptionsService,
    private readonly permissionGuard: PermissionGuard,
  ) { }

  @Get(':visitId')
  @Permissions([Permission.GET_PRESCRIPTION])
  @AuthClaims()
  getPrescriptionByVisitId(
  @Param('visitId', ParseIntPipe) visitId: number,
    @GetUser() user: GetUserDto,
    @Query('checkStock') checkStock?: string,
    @Query('checkPrescriptionProduct') checkPrescriptionProduct?: string,
  ) {
    const options = {
      checkStock: checkStock === 'true',
      checkPrescriptionProduct: checkPrescriptionProduct === 'true',
    };
    return this.prescriptionsService.getPrescriptionByVisitId(user.platformId, visitId, options);
  }

  @Post()
  @AuthClaims()
  async createPrescription(
  @GetUser() user: GetUserDto,
    @Body() data: CreatePrescriptionDto,
  ) {
    const hasPermission = await this.permissionGuard.checkPermissions(user.id, [Permission.CREATE_PRESCRIPTION]);

    return this.prescriptionsService.createPrescription(user, data, hasPermission);
  }

  @Patch(':visitId')
  @Permissions([Permission.UPDATE_PRESCRIPTION])
  @AuthClaims()
  async updatePrescription(
  @GetUser() user: GetUserDto,
    @Param('visitId', ParseIntPipe) visitId: number,
    @Body() data: UpdatePrescriptionByVisitIdDto,
  ) {
    const hasPermission = await this.permissionGuard.checkPermissions(user.id, [Permission.UPDATE_PRESCRIPTION_DOSAGE_TIME]);

    return this.prescriptionsService.updatePrescription(user, visitId, data, hasPermission);
  }

  @Get('by-customer/:customerId')
  @Permissions([Permission.GET_PRESCRIPTIONS])
  @AuthClaims()
  getPrescriptionsByCustomerId(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
  ) {
    return this.prescriptionsService.findPrescriptionByCustomerId(user.platformId, customerId);
  }

  @Get(':prescriptionId/:group')
  @Permissions([Permission.GET_PRESCRIPTION])
  @AuthClaims()
  @ApiParam({ name: 'group', enum: ProductGroup })
  getMedicinePrescription(
  @GetUser() user: GetUserDto,
    @Param('prescriptionId', ParseIntPipe) prescriptionId: number,
    @Param('group') group: ProductGroup,
  ) {
    return this.prescriptionsService.filterPrescriptionProductByGroup(user.platformId, prescriptionId, group);
  }

  @Delete('additional-tag/:itemId')
  @Permissions([Permission.REMOVE_ADDITIONAL_TAG])
  @AuthClaims()
  removeIsAdditionalStatus(
  @GetUser() user: GetUserDto,
    @Param('itemId', ParseIntPipe) itemId: number,
  ) {
    return this.prescriptionsService.removeIsAdditionalStatus(user, itemId);
  }
}
