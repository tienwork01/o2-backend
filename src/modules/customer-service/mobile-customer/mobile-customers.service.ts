import {
  CACHE_CONSTANT, CONTACT_CHANNEL, DEFAULT_CUSTOMER_GROUP_ID, DEFAULT_CUSTOMER_TIER_ID, Errors,
  TEST_OTP_DEFAULT,
  OTP_ENV,
  TEST_PHONE_WHITELIST,
} from '@n-constants';
import { GRPC_NAME } from '@n-constants/grpc.constants';
import { BaseException } from '@n-exceptions';
import { JwtPayloadMobileModel } from '@n-models';
import { SendOtpToCustomerRequest } from '@n-protos/gen/src/protos/notification-services_pb';
import { generateOtpCode } from '@n-utils/otp-generator.util';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientGrpc } from '@nestjs/microservices';
import { MobileAppStatus, NotificationType, OtpDeliveryMethod } from '@prisma/client';
import { Cache } from 'cache-manager';
import { firstValueFrom } from 'rxjs';
import { NotificationPreferenceRepository } from '../notification-preferences/notification-preference.repository';
import { CreateCustomerInfoParams } from './dto/create-customer-info.dto';
import { CustomerLoginDto, RequestOtpToSignInDto, RequestOtpToSignInV2Dto } from './dto/customer-login.dto';
import { CustomerSignUpDto, RequestOtpToSignUpDto } from './dto/customer-sign-up.dto';
import { UpdateCustomerInfoDto } from './dto/update-customer-info.dto';
import { RequestOtpToUpdateCustomerOtpDeliveryMethodDto, UpdateCustomerOtpDeliveryMethodDto } from './dto/update-customer-otp-delivery-method.dto';
import { MobileCustomerRepository } from './mobile-customers.repository';
import { MobileRefreshTokensService } from './mobile-refresh-tokens.service';

@Injectable()
export class MobileCustomersService implements OnModuleInit {
  private notificationClient;

  constructor(
    private readonly customerRepository: MobileCustomerRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mobileRefreshTokenService: MobileRefreshTokensService,
    private readonly notificationPreferenceRepository: NotificationPreferenceRepository,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @Inject(GRPC_NAME.NOTIFICATION_SERVICE) private readonly notificationGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.notificationClient = this.notificationGrpc.getService('NotificationServices');
  }

  public async requestOtp(data: RequestOtpToSignUpDto) {
    const { platformId, phone } = data;

    const customer = await this.checkCustomerExistV2(platformId, phone);

    if (customer) {
      await this.requestOtpToSignInV2(data);
    } else {
      await this.requestOtpToSignUp(data);
    }
  }

  public async requestOtpToSignUp(data: RequestOtpToSignUpDto) {
    const {
      platformId, phone, email, otpDeliveryMethod,
    } = data;

    await this.validateOtpRequestAndSaveLastRequestTime(phone, CACHE_CONSTANT.SIGN_UP_CUSTOMER_OTP_CODE);

    await this.checkValidPhone(platformId, phone);

    if (otpDeliveryMethod === OtpDeliveryMethod.EMAIL && !email) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.EMAIL_REQUIRED_WHEN_OTP_DELIVERY_METHOD_IS_EMAIL);
    }

    let otpCode: string;

    // Check if phone number is in whitelist
    if (this.configService.get('app.otpEnv') === OTP_ENV.BETA || TEST_PHONE_WHITELIST.includes(phone)) {
      otpCode = TEST_OTP_DEFAULT; // Default OTP for test accounts
    } else {
      otpCode = generateOtpCode();

      await this.sendOtpToCustomer(data.platformId, otpCode, {
        phone,
        email,
        otpDeliveryMethod,
      });
    }

    await this.saveOtpToRedis(phone, otpCode, CACHE_CONSTANT.SIGN_UP_CUSTOMER_OTP_CODE);

    // #TODO: Update to return null when testing finish
    return otpCode;
  }

  public async signUp(data: CustomerSignUpDto) {
    const {
      platformId, email, phone, otpCode, otpDeliveryMethod,
    } = data;

    await this.checkValidPhone(platformId, phone);

    const otpCodeFromCache = await this.getOtpFromRedis(phone, CACHE_CONSTANT.SIGN_UP_CUSTOMER_OTP_CODE);

    if (otpCodeFromCache !== otpCode) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.INVALID_OTP);
    }

    const existingContactChannel = await this.customerRepository.getContactChannelByName(platformId, CONTACT_CHANNEL.APP_MOBILE);

    const createdCustomer = await this.createCustomer({
      platformId,
      phone,
      email,
      otpDeliveryMethod,
      contactChannelId: existingContactChannel ? existingContactChannel.id : 1,
    });

    const payload: JwtPayloadMobileModel = {
      platformId: createdCustomer.platformId,
      id: createdCustomer.id,
      phone: createdCustomer.phone,
      name: createdCustomer.name,
      avatarUrl: createdCustomer.avatarUrl,
    };

    // Generate token
    const { accessToken, refreshToken } = await this.generateToken(payload);

    return {
      accessToken,
      refreshToken,
      customer: createdCustomer,
    };
  }

  public async signUpV2(data: CustomerSignUpDto) {
    const {
      platformId, email, phone, otpCode, otpDeliveryMethod,
    } = data;

    const otpCodeFromCache = await this.getOtpFromRedis(phone, CACHE_CONSTANT.SIGN_UP_CUSTOMER_OTP_CODE);

    if (otpCodeFromCache !== otpCode) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.INVALID_OTP);
    }

    const existingContactChannel = await this.customerRepository.getContactChannelByName(platformId, CONTACT_CHANNEL.APP_MOBILE);

    const createdCustomer = await this.createCustomer({
      platformId,
      phone,
      email,
      otpDeliveryMethod,
      contactChannelId: existingContactChannel ? existingContactChannel.id : 1,
    });

    const payload: JwtPayloadMobileModel = {
      platformId: createdCustomer.platformId,
      id: createdCustomer.id,
      phone: createdCustomer.phone,
      name: createdCustomer.name,
      avatarUrl: createdCustomer.avatarUrl,
    };

    // Generate token
    const { accessToken, refreshToken } = await this.generateToken(payload);

    return {
      accessToken,
      refreshToken,
      customer: createdCustomer,
    };
  }

  public async requestOtpToUpdateCustomerOtpDeliveryMethod(data: RequestOtpToUpdateCustomerOtpDeliveryMethodDto) {
    const {
      platformId, otpDeliveryMethod, phone, email,
    } = data;

    const customer = await this.customerRepository.findCustomerByPhoneAndReturnId(platformId, phone);
    if (!customer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_NOT_FOUND);
    }

    await this.validateOtpRequestAndSaveLastRequestTime(phone, CACHE_CONSTANT.UPDATE_CUSTOMER_OTP_DELIVERY_METHOD_OTP_CODE);

    const otpCode = generateOtpCode();

    if (otpDeliveryMethod === OtpDeliveryMethod.EMAIL && !email) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.EMAIL_REQUIRED_WHEN_OTP_DELIVERY_METHOD_IS_EMAIL);
    }

    await this.sendOtpToCustomer(data.platformId, otpCode, {
      phone,
      email,
      otpDeliveryMethod,
    });

    await this.updateOtpInCustomer(customer.id, otpCode);

    // #TODO: Update to return null when testing finish
    return otpCode;
  }

  public async updateCustomerOtpDeliveryMethodAndSignIn(data: UpdateCustomerOtpDeliveryMethodDto) {
    const {
      platformId, phone, otpDeliveryMethod, email, otpCode,
    } = data;

    const customer = await this.validateCustomerAndReturn(platformId, phone);

    if (!customer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_NOT_FOUND);
    }

    if (customer.otp !== otpCode || customer.otpExpiredAt < new Date()) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.INVALID_OTP);
    }

    if (otpDeliveryMethod === OtpDeliveryMethod.EMAIL && !email) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.EMAIL_REQUIRED_WHEN_OTP_DELIVERY_METHOD_IS_EMAIL);
    }

    await this.customerRepository.updateCustomer(customer.id, {
      otpDeliveryMethod,
      ...(otpDeliveryMethod === OtpDeliveryMethod.EMAIL && { email }),
    });

    const payload: JwtPayloadMobileModel = {
      platformId: customer.platformId,
      id: customer.id,
      phone: customer.phone,
      name: customer.name,
      avatarUrl: customer.avatarUrl,
    };

    // Generate token
    const { accessToken, refreshToken } = await this.generateToken(payload);

    return {
      accessToken,
      refreshToken,
      customer,
    };
  }

  public async requestOtpToSignIn(data: RequestOtpToSignInDto) {
    const { platformId, phone } = data;

    const customer = await this.validateCustomerAndReturn(platformId, phone);

    if (!customer.otpDeliveryMethod) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.OTP_DELIVERY_METHOD_REQUIRED_TO_SIGN_IN);
    }

    await this.validateOtpRequestAndSaveLastRequestTime(phone, CACHE_CONSTANT.SIGN_IN_CUSTOMER_OTP_CODE);

    let otpCode: string;

    // Check if phone number is in whitelist
    if (this.configService.get('app.otpEnv') === OTP_ENV.BETA || TEST_PHONE_WHITELIST.includes(phone)) {
      otpCode = TEST_OTP_DEFAULT; // Default OTP for test accounts
    } else {
      otpCode = generateOtpCode();

      await this.sendOtpToCustomer(data.platformId, otpCode, {
        phone,
        email: customer.email,
        otpDeliveryMethod: customer.otpDeliveryMethod,
      });
    }

    await this.updateOtpInCustomer(customer.id, otpCode);

    return null;
  }

  public async requestOtpToSignInV2(data: RequestOtpToSignInV2Dto) {
    const { platformId, phone, otpDeliveryMethod } = data;

    const customer = await this.validateCustomerAndReturn(platformId, phone);

    if (!customer.otpDeliveryMethod && !otpDeliveryMethod) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.OTP_DELIVERY_METHOD_REQUIRED_TO_SIGN_IN);
    }

    await this.validateOtpRequestAndSaveLastRequestTime(phone, CACHE_CONSTANT.SIGN_IN_CUSTOMER_OTP_CODE);

    let otpCode: string;

    // Check if phone number is in whitelist
    if (this.configService.get('app.otpEnv') === OTP_ENV.BETA || TEST_PHONE_WHITELIST.includes(phone)) {
      otpCode = TEST_OTP_DEFAULT; // Default OTP for test accounts
    } else {
      otpCode = generateOtpCode();

      await this.sendOtpToCustomer(data.platformId, otpCode, {
        phone,
        email: customer.email,
        otpDeliveryMethod,
      });
    }

    await this.updateOtpInCustomer(customer.id, otpCode);

    return null;
  }

  public async customerLogin(loginData: CustomerLoginDto) {
    const { phone, otpCode, platformId } = loginData;

    await this.validateOtpRequestAndSaveLastRequestTime(phone, CACHE_CONSTANT.SIGN_IN_CUSTOMER_OTP_CODE, true);

    const customer = await this.validateCustomerAndReturn(platformId, phone);

    if (!customer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_NOT_FOUND);
    }

    if (customer.otp !== otpCode || customer.otpExpiredAt < new Date()) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.INVALID_OTP);
    }

    if (customer.mobileAppStatus !== MobileAppStatus.INSTALLED) {
      await this.customerRepository.updateMobileAppStatus(customer.id, MobileAppStatus.INSTALLED);
    }

    const payload: JwtPayloadMobileModel = {
      platformId: customer.platformId,
      id: customer.id,
      phone: customer.phone,
      name: customer.name,
      avatarUrl: customer.avatarUrl,
    };

    // Generate token
    const { accessToken, refreshToken } = await this.generateToken(payload);

    return {
      accessToken,
      refreshToken,
      customer,
    };
  }

  public async customerLoginV2(loginData: CustomerLoginDto) {
    const { phone, otpCode, platformId } = loginData;

    await this.validateOtpRequestAndSaveLastRequestTime(phone, CACHE_CONSTANT.SIGN_IN_CUSTOMER_OTP_CODE, true);

    const customer = await this.checkCustomerExistV2(platformId, phone);

    if (!customer) {
      return this.signUpV2(loginData);
    }

    if (customer.otp !== otpCode || customer.otpExpiredAt < new Date()) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.INVALID_OTP);
    }

    if (customer.mobileAppStatus !== MobileAppStatus.INSTALLED) {
      await this.customerRepository.updateMobileAppStatus(customer.id, MobileAppStatus.INSTALLED);
    }

    const payload: JwtPayloadMobileModel = {
      platformId: customer.platformId,
      id: customer.id,
      phone: customer.phone,
      name: customer.name,
      avatarUrl: customer.avatarUrl,
    };

    // Generate token
    const { accessToken, refreshToken } = await this.generateToken(payload);

    return {
      accessToken,
      refreshToken,
      customer,
    };
  }

  public async refresh(refreshToken: string | null) {
    // Verify refreshToken
    const payload = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.configService.get('app.mobileRefreshTokenSecret'),
    });

    delete payload.iat;
    delete payload.exp;

    // Check refreshToken in white list
    const foundedRefreshToken = await this.mobileRefreshTokenService.findByValue(
      refreshToken,
    );

    if (!foundedRefreshToken) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.INVALID_REFRESH_TOKEN);
    }

    // Check customer exist
    const customer = await this.customerRepository.findCustomerById(payload.platformId, payload.id);
    if (!customer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_NOT_FOUND);
    }

    // Generate accessToken
    const accessToken = await this.jwtService.signAsync({
      ...payload,
      refreshTokenId: foundedRefreshToken.id,
    });

    return {
      accessToken,
      customer,
    };
  }

  public async logout(customerId: number) {
    return this.txHost.withTransaction(async () => {
      await this.mobileRefreshTokenService.deleteByCustomerId(customerId);

      await this.customerRepository.updateCustomerOtp(customerId, {
        otp: null,
        otpExpiredAt: null,
      });
    });
  }

  // OTP IN CUSTOMER
  private async updateOtpInCustomer(customerId: number, otpCode: string) {
    const otpExpiredTime = this.configService.get('app.mobileOtpExpTime');
    const otpExpiredAt = new Date(Number(Date.now()) + Number(otpExpiredTime));

    await this.customerRepository.updateCustomerOtp(customerId, {
      otp: otpCode,
      otpExpiredAt,
    });
  }

  private async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string; otpDeliveryMethod: OtpDeliveryMethod }) {
    const requestData = new SendOtpToCustomerRequest({
      platformId,
      otpCode,
      data,
    });

    try {
      const request = await this.notificationClient.sendOtpToCustomer(requestData);

      await firstValueFrom(request);
    } catch (error) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.ERROR_SENDING_OTP);
    }
  }

  private async checkValidPhone(platformId: number, phone: string) {
    const customer = await this.customerRepository.findCustomerByPhoneAndReturnId(platformId, phone);

    if (customer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_ALREADY_EXISTS);
    }
  }

  private async validateCustomerAndReturn(platformId: number, phone: string) {
    const customer = await this.customerRepository.findCustomerByPhoneAndReturn(platformId, phone);
    if (!customer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_NOT_FOUND);
    }

    return customer;
  }

  // GENERATE TOKEN
  private async generateToken(
    payload: JwtPayloadMobileModel,
  ) {
    // Generate refreshToken
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get('app.mobileRefreshTokenSecret'),
      expiresIn: `${this.configService.get('app.mobileRefreshTokenExpTime')}`,
    });

    const newRefreshToken = await this.mobileRefreshTokenService.create({
      value: refreshToken,
      customerId: payload.id,
      platformId: payload.platformId,
    });

    // Generate accessToken with payload have refreshTokenId
    const accessToken = await this.jwtService.signAsync({
      ...payload,
      refreshTokenId: newRefreshToken.id,
    }, {
      secret: this.configService.get('app.mobileAccessTokenSecret'),
      expiresIn: `${this.configService.get('app.mobileAccessTokenExpTime')}`,
    });

    return {
      refreshToken,
      accessToken,
    };
  }

  // REQUEST OTP REDIS
  private async validateOtpRequestAndSaveLastRequestTime(phone: string, prefix: string, skipRateLimit = false) {
    const lastRequestKey = `LAST_REQUEST_KEY_${prefix}${phone}`;
    const dailyLimitKey = `DAILY_OTP_LIMIT_${prefix}${phone}`;

    const OTP_RESEND_TIME = this.configService.get('app.mobileOtpResendTime');
    const MAX_DAILY_REQUESTS = 5;
    const ONE_DAY_IN_SECONDS = 86400; // 24 hours

    // Check daily limit first
    const dailyRequestCount = await this.cacheManager.get(dailyLimitKey);
    const currentCount = dailyRequestCount ? parseInt(dailyRequestCount as string, 10) : 0;

    if (currentCount >= MAX_DAILY_REQUESTS) {
      throw new BaseException({
        ...Errors.CUSTOMER_MOBILE.OTP_DAILY_LIMIT_EXCEEDED,
        message: 'Số lần gửi mã OTP đã vượt quá số lượng tối đa trong ngày. Vui lòng thử lại sau.',
      });
    }

    // Check rate limit (spam prevention) - skip when verifying/login
    if (!skipRateLimit) {
      const lastRequestTime = await this.cacheManager.get(lastRequestKey);
      const timeElapsed = lastRequestTime
        ? Date.now() - parseInt(lastRequestTime as string, 10)
        : null;

      if (timeElapsed !== null && timeElapsed < OTP_RESEND_TIME) {
        const remainingTime = Math.ceil((OTP_RESEND_TIME - timeElapsed) / 1000);
        throw new BaseException({
          ...Errors.CUSTOMER_MOBILE.RATE_LIMIT_EXCEEDED,
          message: `Vui lòng chờ ${remainingTime} giây trước khi yêu cầu mã OTP mới`,
        });
      }

      await this.cacheManager.set(
        lastRequestKey,
        Date.now().toString(),
        {
          ttl: OTP_RESEND_TIME / 1000,
        },
      );
    }

    // Increment daily counter
    const newCount = currentCount + 1;

    // Get TTL of existing key to preserve expiry time
    let ttl = ONE_DAY_IN_SECONDS;
    if (dailyRequestCount) {
      const existingTtl = await this.cacheManager.store.ttl(dailyLimitKey);
      if (existingTtl > 0) {
        ttl = existingTtl;
      }
    }

    await this.cacheManager.set(
      dailyLimitKey,
      newCount.toString(),
      {
        ttl,
      },
    );
  }

  private async saveOtpToRedis(phone: string, otpCode: string, prefix: string) {
    const OTP_EXPIRED_TIME = this.configService.get('app.mobileOtpExpTime');

    // Store OTP code in redis
    await this.cacheManager.set(
      `STORE_OTP_${prefix}${phone}`,
      otpCode,
      {
        ttl: OTP_EXPIRED_TIME / 1000,
      },
    );
  }

  private async getOtpFromRedis(phone: string, prefix: string) {
    return this.cacheManager.get(`STORE_OTP_${prefix}${phone}`);
  }

  private async createNotificationPreferences(platformId: number, customerId: number, preferences: NotificationType[]) {
    const preferencesToCreate = preferences.map((type) => ({ customerId, platformId, type }));
    await this.notificationPreferenceRepository.createMany(preferencesToCreate);
  }

  // CRUD CUSTOMER
  public async checkCustomerExist(platformId: number, phone: string) {
    const customer = await this.customerRepository.findCustomerByPhoneAndReturnId(platformId, phone);

    if (customer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_ALREADY_EXISTS);
    }

    return null;
  }

  public async checkCustomerExistV2(platformId: number, phone: string) {
    return this.customerRepository.findCustomerByPhoneAndReturn(platformId, phone);
  }

  private async createCustomer(data: CreateCustomerInfoParams) {
    const groupId = DEFAULT_CUSTOMER_GROUP_ID;
    const tierId = DEFAULT_CUSTOMER_TIER_ID;

    const isExistCustomer = await this.customerRepository.findCustomerByPhoneAndReturnId(data.platformId, data.phone);

    if (isExistCustomer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_ALREADY_EXISTS);
    }

    // if (!data.otpDeliveryMethod) {
    //   throw new BaseException(Errors.CUSTOMER_MOBILE.OTP_DELIVERY_METHOD_REQUIRED);
    // }

    const createdCustomer = await this.txHost.withTransaction(async () => {
      const newCustomer = await this.customerRepository.createCustomer({
        platformId: data.platformId,
        phone: data.phone,
        otpDeliveryMethod: data.otpDeliveryMethod,
        email: data.email,
        name: '',
        groupId,
        tierId,
        contactChannelId: data.contactChannelId,
        mobileAppStatus: MobileAppStatus.INSTALLED,
      });

      await this.createNotificationPreferences(data.platformId, newCustomer.id, [
        NotificationType.INTERNAL_APP,
        NotificationType.EMAIL,
        NotificationType.SMS,
      ]);

      return newCustomer;
    });

    return createdCustomer;
  }

  public async getCustomerById(platformId: number, customerId: number) {
    return this.customerRepository.findCustomerById(platformId, customerId, {
      tier: true,
    });
  }

  public async updateCustomerInfo(platformId: number, customerId: number, updatedData: UpdateCustomerInfoDto) {
    const customer = await this.customerRepository.findCustomerById(platformId, customerId);

    if (!customer) {
      throw new BaseException(Errors.CUSTOMER_MOBILE.CUSTOMER_NOT_FOUND);
    }

    return this.customerRepository.updateCustomer(customerId, updatedData);
  }
}
