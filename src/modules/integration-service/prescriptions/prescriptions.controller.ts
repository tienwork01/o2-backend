import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import {
  Body,
  Controller, Get, Param, ParseIntPipe, Patch, Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { COMMON_CONSTANT, Permission } from '@n-constants';
import { SseHeader } from '@n-decorators/sse-decorator';
import { from } from 'rxjs';
import { Response } from 'express';
import { PermissionGuard } from '@n-guards/permission.guard';
import { FilterPrescriptionDto } from './dtos/filter-prescription.dto';
import { PrescriptionsService } from './prescriptions.service';
import { SendPrescriptionDto } from './dtos/send-prescription.dto';

@Controller('integrated-prescriptions')
@ApiTags('Integrated Prescriptions')
export class PrescriptionsController {
  constructor(
    private readonly prescriptionsService: PrescriptionsService,
    private readonly streamingService: StreamingService,
    private readonly permissionGuard: PermissionGuard,
  ) { }

  @Get()
  @Permissions([Permission.GET_INTEGRATED_PRESCRIPTIONS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() query: FilterPrescriptionDto,
  ) {
    const hasViewAllPermission = await this.permissionGuard.checkPermissions(user.id, [Permission.GET_ALL_INTEGRATED_PRESCRIPTIONS]);

    if (!hasViewAllPermission) {
      query.doctorIds = [user.id];
    }

    return this.prescriptionsService.findAll(user.platformId, query);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_INTEGRATED_PRESCRIPTIONS])
  @AuthClaims()
  async export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterPrescriptionDto,
  ) {
    const platformId = user?.platformId;

    const createFetchFunc = (offset: number) => from(this.prescriptionsService.export(platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get(':id')
  @Permissions([Permission.GET_INTEGRATED_PRESCRIPTION])
  @AuthClaims()
  findById(
  @GetUser() user: GetUserDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.prescriptionsService.findById(user.platformId, id);
  }

  @Patch('send-prescriptions')
  @AuthClaims()
  sendPrescriptions(
  @GetUser() user: GetUserDto,
    @Body() body: SendPrescriptionDto,
  ) {
    return this.prescriptionsService.send(user, body);
  }
}
