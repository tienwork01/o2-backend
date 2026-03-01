import { COMMON_CONSTANT, Errors, Permission } from '@n-constants';
import {
  AuthClaims, GetUser, Permissions,
} from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { GetQRCodeCustomerDto, GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { CreateUserDto } from '@n-modules/auth-service/users/dto';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { from } from 'rxjs';
import { CustomersService } from './customers.service';
import { CreateCustomerDto, CreateCustomerWithCreatorInfoDto } from './dto/create-customer.dto';
import { CreatorInfo } from './dto/creator-info.dto';
import { FilterCustomerDto } from './dto/filter-customer.dto';
import { UpdateCustomerCreatorDto } from './dto/update-customer-creator.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { UpdateStatusCustomerDto } from './dto/update-status-customer.dto';

@Controller('customers')
@ApiTags('Customer')
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly streamingService: StreamingService,
  ) { }

  @Get()
  @Permissions([Permission.GET_CUSTOMERS])
  @AuthClaims()
  async findCustomers(
  @Req() request: any,
    @Query() filter?: FilterCustomerDto,
  ) {
    const platformId = request?.user?.platformId;
    return this.customersService.findCustomers(platformId, filter);
  }

  @Get('export')
  @SseHeader()
  @Permissions([Permission.EXPORT_CUSTOMERS])
  @AuthClaims()
  export(
  @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterCustomerDto,
  ) {
    const createFetchFunc = (offset: number) => from(this.customersService.export(user.platformId, filter, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('phone/:customerId')
  @Permissions([Permission.GET_CUSTOMER])
  @AuthClaims()
  async findCustomerPhone(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
  ) {
    const platformId = user?.platformId;
    return this.customersService.findCustomerPhone(platformId, customerId);
  }

  @Get('oldId/:customerId')
  @Permissions([Permission.GET_CUSTOMER])
  @AuthClaims()
  async findCustomerByOldId(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
  ) {
    const platformId = user?.platformId;
    return this.customersService.findCustomerByOldId(platformId, customerId);
  }

  @Get('find-by-phone/:phone')
  @Permissions([Permission.GET_CUSTOMER])
  @AuthClaims()
  async findCustomerByPhone(
  @GetUser() user: GetUserDto,
    @Param('phone') phone: string,
  ) {
    const platformId = user?.platformId;
    return this.customersService.findCustomerByPhone(platformId, phone);
  }

  @Get(':customerId')
  @Permissions([Permission.GET_CUSTOMER])
  @AuthClaims()
  async findCustomer(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
  ) {
    const platformId = user?.platformId;
    return this.customersService.findCustomer(platformId, customerId);
  }

  @Post()
  @Permissions([Permission.CREATE_CUSTOMER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateUserDto })
  async createCustomer(@Body() data: CreateCustomerDto, @GetUser() user: GetUserDto) {
    const platformId = user?.platformId;
    const creatorInfo: CreatorInfo = {
      creatorPhone: user.phone,
      creatorId: user.id,
      creatorName: user.name,
      creatorTitleIds: user.titleIds,
    };
    return this.customersService.createCustomer(platformId, data, creatorInfo);
  }

  @Post('with-creator-info')
  @Permissions([Permission.CREATE_CUSTOMER])
  @AuthClaims()
  @ApiOkResponse({ type: CreateUserDto })
  async createCustomerWithCreatorInfo(@Body() data: CreateCustomerWithCreatorInfoDto, @GetUser() user: GetUserDto) {
    const platformId = user?.platformId;
    const {
      creatorPhone, creatorId, creatorName, creatorTitleIds, ...rest
    } = data;
    const creatorInfo: CreatorInfo = {
      creatorPhone,
      creatorId,
      creatorName,
      creatorTitleIds,
    };
    return this.customersService.createCustomer(platformId, rest, creatorInfo);
  }

  @Patch(':id')
  @Permissions([Permission.UPDATE_CUSTOMER, Permission.UPDATE_CUSTOMER_APP_DOWNLOAD])
  @AuthClaims()
  async updateCustomer(
  @Param('id') id: string,
    @Body() data: UpdateCustomerDto,
    @Req() request: any,
  ) {
    const platformId = request?.user?.platformId;
    return this.customersService.updateCustomerById(platformId, +id, data);
  }

  @Get('qr-code/:customerId')
  async findCustomerByQRCode(
  @Query('token') token: string,
    @Param('customerId', ParseIntPipe) customerId: number,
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

    return this.customersService.findCustomer(data?.platformId, customerId);
  }

  @Patch('qr-code/:customerId')
  async updateByQRCode(
  @Query('token') token: string,
    @Param('customerId', ParseIntPipe) customerId: number,
    @Body() updateUserDto: UpdateCustomerDto,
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

    if (data.customerId !== customerId) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_NOT_FOUND);
    }

    return this.customersService.updateCustomerById(data.platformId, customerId, updateUserDto);
  }

  @Patch(':id/update-status')
  @Permissions([Permission.UPDATE_CUSTOMER])
  @AuthClaims()
  updateCustomerStatus(
  @Param('id') id: number,
    @Body() data: UpdateStatusCustomerDto,
    @GetUser() user: GetUserDto,
  ) {
    const platformId = user?.platformId;
    return this.customersService.updateCustomerStatus(id, platformId, data.isActive);
  }

  @Get(':customerId/visit-images')
  @Permissions([Permission.GET_CUSTOMER])
  @AuthClaims()
  async getAllVisitImages(@Param('customerId', ParseIntPipe) customerId: number, @GetUser() user: GetUserDto) {
    const platformId = user?.platformId;
    return this.customersService.getAllVisitImagesByCustomerId(platformId, customerId);
  }

  @Patch('creator/:id')
  @Permissions([Permission.UPDATE_CUSTOMER_CREATOR])
  @AuthClaims()
  async updateCustomerCreator(
  @Param('id') id: string,
    @Body() data: UpdateCustomerCreatorDto,
    @Req() request: any,
  ) {
    const platformId = request?.user?.platformId;
    return this.customersService.updateCustomerById(platformId, +id, data);
  }
}
