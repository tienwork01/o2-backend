import {
  Body, Controller, Get, Param, ParseIntPipe, Post, Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GetQRCodeCustomerDto, GetUserDto } from '@n-dtos';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { BaseException } from '@n-exceptions';
import { COMMON_CONSTANT, Errors, Permission } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { Response } from 'express';
import { from } from 'rxjs';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { FilterReviewsDto } from './dto/filter-review.dto';
import { ReviewService } from './review.service';
import { CreateReviewsDto } from './dto/create-review.dto';

@Controller('reviews')
@ApiTags('Review')
export class ReviewController {
  constructor(
    private readonly reviewService: ReviewService,
    private readonly streamingService: StreamingService,
    private jwtService: JwtService,
    private readonly configService: ConfigService,
  ) { }

  @Get()
  @Permissions([Permission.GET_REVIEWS])
  @AuthClaims()
  async findAll(
  @GetUser() user: GetUserDto,
    @Query() filter?: FilterReviewsDto,
  ) {
    const platformId = user?.platformId;
    const hasPermissionBranchIds = user?.branchIds;
    if (!Array.isArray(hasPermissionBranchIds) || hasPermissionBranchIds.length === 0) {
      return [];
    }

    if (!Array.isArray(filter.branchIds)) {
      filter.branchIds = hasPermissionBranchIds;
    } else {
      filter.branchIds = filter.branchIds.filter((branchId) => hasPermissionBranchIds.includes(branchId));
    }

    return this.reviewService.findAll(platformId, filter);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_REVIEWS])
  @AuthClaims()
  async export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter?: FilterReviewsDto,
  ) {
    const platformId = user?.platformId;
    const hasPermissionBranchIds = user?.branchIds;
    if (!Array.isArray(hasPermissionBranchIds) || hasPermissionBranchIds.length === 0) {
      return [];
    }

    if (!Array.isArray(filter.branchIds)) {
      filter.branchIds = hasPermissionBranchIds;
    } else {
      filter.branchIds = filter.branchIds.filter((branchId) => hasPermissionBranchIds.includes(branchId));
    }

    const createFetchFunc = (offset: number) => from(this.reviewService.export(platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Post()
  async createByToken(
  @Query('token') token: string,
    @Body() createReviewsDto: CreateReviewsDto,
  ) {
    let data: GetQRCodeCustomerDto;

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
      data = payload;
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.reviewService.create(createReviewsDto, data.platformId, data.customerId);
  }

  @Get('/types')
  async getTypes(
  @Query('token') token: string,

  ) {
    try {
      await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.reviewService.getTypes();
  }

  @Get('by-token')
  async getByVisitIdByToken(
  @Query('visitId', ParseIntPipe) visitId: number,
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

    return this.reviewService.getByVisitId(customerData.platformId, visitId);
  }

  @Get(':id')
  async getById(
  @Query('token') token: string,
    @Param('id', ParseIntPipe) id: number,

  ) {
    let data: GetQRCodeCustomerDto;

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('app.qrCodeTokenSecret'),
      });
      data = payload;
    } catch (err) {
      throw new BaseException(Errors.AUTH.INVALID_TOKEN);
    }

    return this.reviewService.getById(data.platformId, id);
  }
}
