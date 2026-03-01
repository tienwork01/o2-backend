import {
  AuthClaims, AuthToken, GetUser, Permissions,
} from '@n-decorators';
import { ClearCookieInterceptor, CookieInterceptor } from '@n-interceptors';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { Permission } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { SkipRequestLog } from '@n-decorators/skip-request-log.decorator';
import { AuthService } from './auth.service';
import {
  ForgotPasswordDto,
  LoginDto,
  OtpDto,
  RegisterDto,
  ResetPasswordDto,
} from './dtos';

@Controller('auth')
@ApiTags('Auth')
@SkipRequestLog()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Permissions([Permission.CREATE_USER])
  @AuthClaims()
  async register(@Body() registrationData: RegisterDto) {
    return this.authService.register(registrationData);
  }

  @Post('login')
  @UseInterceptors(CookieInterceptor)
  async logIn(@Body() loginData: LoginDto) {
    return this.authService.login(loginData);
  }

  @Get('refresh-token')
  async refresh(@Req() request: Request) {
    const { refreshToken } = request.cookies;
    return this.authService.refresh(refreshToken);
  }

  @Post('logout')
  @AuthToken()
  @UseInterceptors(ClearCookieInterceptor)
  async logOut(@Req() request) {
    return this.authService.logOut(request?.user?.refreshTokenId);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.authService.forgotPassword(body);
  }

  @Post('otp')
  async getAccessTokenByOTP(@Body() body: OtpDto) {
    return this.authService.getAccessTokenByOTP(body);
  }

  @Post('reset-password')
  @AuthToken()
  async resetPassword(@Body() body: ResetPasswordDto, @Req() request) {
    await this.authService.resetPassword(body, request.user.id);
  }

  @Get('qr-code-token/:customerId')
  @Permissions([Permission.GET_CUSTOMER_TOKEN])
  @AuthClaims()
  async getQRCodeToken(
  @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
  ) {
    return this.authService.getQRCodeToken(user.platformId, customerId);
  }
}
