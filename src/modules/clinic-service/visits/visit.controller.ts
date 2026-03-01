import {
  Body,
  Controller, Delete, Get, Param, ParseIntPipe, Patch, Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Errors, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetQRCodeCustomerDto, GetUserDto } from '@n-dtos';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { BaseException } from '@n-exceptions';
import { CreateVisitDto } from './dto/create-visit.dto';
import { UpdateVisitDto, UpdateIsPrintedDto } from './dto/update-visit.dto';
import { VisitService } from './visit.service';
import { CreateVisitedImageDto } from '../images/dto/create-img.dto';
import { UpdateVisitPeelTimeDto } from './dto/update-visit-peel-time.dto';
import { UpdateVisitComplainStatusDto } from './dto/update-visit-complain-status';
import { UpdateStaffVisitMovementDto } from './dto/update-staff-visit-movement.dto';
import { FilterVisitHistoriesDto } from './dto/filter-visit-histories.dto';
import { FilterVisitSummaryDto } from './dto/filter-visit-summary.dto';
import { CreateTestImageDto } from '../test-images/dto/create-img.dto';
import { UpdateTestCommentDto } from './dto/update-test-comment.dto';
import { CreateVisitComplaintDto } from './dto/create-complaint.dto';

@Controller('visits')
@ApiTags('Visits')
export class VisitController {
  constructor(
    private readonly visitService: VisitService,
    private jwtService: JwtService,
    private readonly configService: ConfigService,
  ) { }

  @Get('summary')
  @Permissions([Permission.GET_VISIT_SUMMARY])
  @AuthClaims()
  getVisitSummary(
  @GetUser() user: GetUserDto,
    @Query() query: FilterVisitSummaryDto,
  ) {
    return this.visitService.getVisitSummary(user.platformId, query);
  }

  @Get('visit-histories/:customerId')
  @Permissions([Permission.GET_VISITS])
  @AuthClaims()
  async getListVisitHistories(
  @Param('customerId', ParseIntPipe) customerId: number,
    @GetUser() user: GetUserDto,
    @Query() query: FilterVisitHistoriesDto,
  ) {
    return this.visitService.getListVisitHistories(user.platformId, customerId, query);
  }

  @Get('visit-movements/:visitId')
  @Permissions([Permission.GET_VISITS])
  @AuthClaims()
  getListVisitMovementsByVisitId(
  @Param('visitId', ParseIntPipe) visitId: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.visitService.getListVisitMovementsByVisitId(user.platformId, visitId);
  }

  @Get('visit-movements/by-token/:visitId')
  async getListVisitMovementsByVisitIdByToken(
  @Param('visitId', ParseIntPipe) visitId: number,
    @Query('token') token: string,
  ) {
    let customerData: GetQRCodeCustomerDto;

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
      customerData = payload;
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.visitService.getListVisitMovementsByVisitId(customerData.platformId, visitId);
  }

  @Patch('visit-movements/:id')
  @Permissions([Permission.GET_VISITS])
  @AuthClaims()
  updateStaffVisitMovement(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateStaffVisitMovementDto,
  ) {
    return this.visitService.updateStaffFromVisitMovement(user.platformId, id, data);
  }

  @Post()
  @Permissions([Permission.CREATE_VISIT])
  @AuthClaims()
  create(
  @GetUser() user: GetUserDto,
    @Body() data: CreateVisitDto,
  ) {
    return this.visitService.create(user, data);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  update(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateVisitDto,
  ) {
    return this.visitService.update(id, user.platformId, data);
  }

  @Patch(':id/serving')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  serving(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.visitService.serving(id, user);
  }

  @Patch(':id/printed')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  printed(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() { isPrinted }: UpdateIsPrintedDto,
  ) {
    return this.visitService.printed(id, user.platformId, isPrinted);
  }

  @Patch(':id/peel')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  updateCustomerInteractionPeelTime(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateVisitPeelTimeDto,
  ) {
    return this.visitService.updateCustomerPeelInteractionTime(user.platformId, id, data);
  }

  @Get('by-pin/:pin')
  async getVisitDataByPin(
  @Param('pin') pin: string,
  ) {
    return this.visitService.getVisitDataByPin(pin);
  }

  @Get(':id')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  findOne(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.visitService.findOne(user.platformId, id);
  }

  @Post(':id/images')
  @AuthClaims()
  createImageByVisitedId(
  @Param('id', ParseIntPipe) visitId: number,
    @Body() data: CreateVisitedImageDto[],
    @GetUser() user: GetUserDto,
  ) {
    return this.visitService.createImageByVisitedId(user.platformId, visitId, data);
  }

  @Get(':id/images')
  @AuthClaims()
  getImageByVisitedId(
  @Param('id', ParseIntPipe) visitId: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.visitService.getImageByVisitedId(user.platformId, visitId);
  }

  @Post('complaint-visit')
  // @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  createVisitComplaint(
  @GetUser() user: GetUserDto,
    @Body() data: CreateVisitComplaintDto,
  ) {
    return this.visitService.createComplaint(user.platformId, data);
  }

  @Delete('images/:id')
  @AuthClaims()
  deleteImageById(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.visitService.deleteImageById(user.platformId, id);
  }

  @Post(':id/test-images')
  @AuthClaims()
  createTestImage(
  @Param('id', ParseIntPipe) visitId: number,
    @Body() data: CreateTestImageDto,
    @GetUser() user: GetUserDto,
  ) {
    return this.visitService.createTestImage(user.platformId, visitId, data);
  }

  @Delete(':id/test-images')
  @AuthClaims()
  deleteTestImageById(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
  ) {
    return this.visitService.deleteTestImageById(user.platformId, id);
  }

  @Patch(':id/test-comment')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  updateTestComment(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateTestCommentDto,
  ) {
    return this.visitService.updateTestComment(user.platformId, id, data);
  }

  @Patch('complain/:id')
  @Permissions([Permission.UPDATE_VISIT])
  @AuthClaims()
  updateComplainStatus(
  @Param('id', ParseIntPipe) id: number,
    @GetUser() user: GetUserDto,
    @Body() data: UpdateVisitComplainStatusDto,
  ) {
    return this.visitService.updateComplainStatus(user.platformId, id, data);
  }

  @Get('staff/by-token/:visitId')
  async getListStaffVisitByToken(
  @Param('visitId', ParseIntPipe) visitId: number,
    @Query('token') token: string,
  ) {
    let customerData: GetQRCodeCustomerDto;

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
      customerData = payload;
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.visitService.getListStaffVisit(customerData.platformId, visitId);
  }
}
