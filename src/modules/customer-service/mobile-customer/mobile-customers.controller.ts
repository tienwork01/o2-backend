import { AuthMobileToken } from '@n-decorators';
import {
  Body, Controller, Get, Patch, Post, Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CheckCustomerExistDto } from './dto/check-customer-exist.dto';
import {
  CustomerLoginDto,
  RefreshTokenDto,
  RequestOtpToSignInDto,
  RequestOtpToSignInV2Dto,
} from './dto/customer-login.dto';
import { CustomerSignUpDto, RequestOtpToSignUpDto } from './dto/customer-sign-up.dto';
import { UpdateCustomerInfoDto } from './dto/update-customer-info.dto';
import { RequestOtpToUpdateCustomerOtpDeliveryMethodDto, UpdateCustomerOtpDeliveryMethodDto } from './dto/update-customer-otp-delivery-method.dto';
import { MobileCustomersService } from './mobile-customers.service';

@Controller('mobile-customers')
@ApiTags('Mobile Customers')
export class MobileCustomersController {
  constructor(private readonly mobileCustomersService: MobileCustomersService) { }

  @Post('otp-request')
  async requestOtp(@Body() body: RequestOtpToSignUpDto) {
    const result = await this.mobileCustomersService.requestOtp(body);
    return result;
  }

  @Post('sign-up/otp-request')
  async requestOtpToSignUp(@Body() body: RequestOtpToSignUpDto) {
    const result = await this.mobileCustomersService.requestOtpToSignUp(body);
    return result;
  }

  @Post('sign-up')
  async customerSignUp(@Body() body: CustomerSignUpDto) {
    const result = await this.mobileCustomersService.signUp(body);
    return result;
  }

  @Post('otp-delivery-method/otp-request')
  async requestOtpToUpdateCustomerOtpDeliveryMethod(@Body() body: RequestOtpToUpdateCustomerOtpDeliveryMethodDto) {
    const result = await this.mobileCustomersService.requestOtpToUpdateCustomerOtpDeliveryMethod(body);
    return result;
  }

  @Patch('otp-delivery-method')
  async updateCustomerOtpDeliveryMethodDto(@Body() body: UpdateCustomerOtpDeliveryMethodDto) {
    const result = await this.mobileCustomersService.updateCustomerOtpDeliveryMethodAndSignIn(body);
    return result;
  }

  @Post('sign-in/otp-request')
  async requestOtpToSignIn(@Body() body: RequestOtpToSignInDto) {
    const result = await this.mobileCustomersService.requestOtpToSignIn(body);
    return result;
  }

  @Post('sign-in/otp-request-v2')
  async requestOtpToSignInV2(@Body() body: RequestOtpToSignInV2Dto) {
    const result = await this.mobileCustomersService.requestOtpToSignInV2(body);
    return result;
  }

  @Post('sign-in')
  async customerLogin(@Body() body: CustomerLoginDto) {
    const result = await this.mobileCustomersService.customerLogin(body);
    return result;
  }

  @Post('sign-in-v2')
  async customerLoginV2(@Body() body: CustomerLoginDto) {
    const result = await this.mobileCustomersService.customerLoginV2(body);
    return result;
  }

  @Post('refresh-token')
  async refresh(@Body() body: RefreshTokenDto) {
    const result = await this.mobileCustomersService.refresh(body.refreshToken);
    return result;
  }

  @Post('logout')
  @AuthMobileToken()
  async logout(@Req() request) {
    const customerId = request?.user?.id;
    const result = await this.mobileCustomersService.logout(customerId);
    return result;
  }

  @Post('customer/check-exist')
  async checkCustomerExist(@Body() body: CheckCustomerExistDto) {
    const { platformId, phone } = body;
    const result = await this.mobileCustomersService.checkCustomerExist(platformId, phone);
    return result;
  }

  @Get('customer/me')
  @AuthMobileToken()
  async getCustomer(@Req() request) {
    const platformId = request?.user?.platformId;
    const customerId = request?.user?.id;
    const result = await this.mobileCustomersService.getCustomerById(platformId, customerId);
    return result;
  }

  @Patch('customer/me')
  @AuthMobileToken()
  async updateCustomer(@Req() request, @Body() body: UpdateCustomerInfoDto) {
    const platformId = request?.user?.platformId;
    const customerId = request?.user?.id;
    const result = await this.mobileCustomersService.updateCustomerInfo(platformId, customerId, body);
    return result;
  }
}
