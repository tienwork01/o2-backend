import {
  ENDPOINTS, Errors, ZALO_JOB_NAME,
  ZNS_TRACKING_ID,
} from '@n-constants';
import {
  ZNS_CARE_OTP_TEMPLATE_ID,
  ZNS_CARE_APPOINTMENT_TEMPLATE_ID,
  ZNS_CARE_APPOINTMENT_WITH_NURSE_TEMPLATE_ID,
  ZNS_CARE_SIGNATURE_WARNING_TEMPLATE_ID,
} from '@n-constants/common.constant';
import { BaseException } from '@n-exceptions';
import { logger } from '@n-utils';
import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationStatus } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import * as querystring from 'querystring';
import { firstValueFrom } from 'rxjs';
import { NotificationRepository } from '../../notifications/notification.repository';
import { ZaloRepository } from '../zalo.repository';
import { FnsService } from '../fns.service';
import { IZaloSenderStrategy } from './zalo-sender-strategy.interface';

enum ZaloGrantType {
  AUTHORIZATION_CODE = 'authorization_code',
  REFRESH_TOKEN = 'refresh_token',
}

const PLATFORM_ID = 1;

@Injectable()
export class CareZaloSenderStrategy implements IZaloSenderStrategy {
  private readonly loggerTerminal = new Logger('CareZaloSenderStrategy');

  private readonly logger = logger({
    infoFile: 'notification-zalo-info.log',
    errorFile: 'notification-zalo-error.log',
  });

  private zaloSecretKey: string;

  private zaloAppId: string;

  private zaloCode: string;

  private tokens: {
    accessToken?: string;
    refreshToken?: string;
    expiredAt?: Date;
  } = {};

  private isRefreshing = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly zaloRepository: ZaloRepository,
    private readonly fnsService: FnsService,
    private readonly notificationRepository: NotificationRepository,
  ) {
    // Care OA uses different config keys
    this.zaloSecretKey = this.configService.get('app.zaloCareSecretKey');
    this.zaloAppId = this.configService.get('app.zaloCareAppId');
    this.zaloCode = this.configService.get('app.zaloCareCode');
    if (!this.zaloSecretKey || !this.zaloAppId || !this.zaloCode) {
      this.logger.warn('Zalo Care OA environment variables are not configured properly. Some features may be disabled.');
    }
  }

  async sendZalo(name: string, notificationId: number, data: any) {
    if (name === ZALO_JOB_NAME.SEND_OTP) {
      await this.fnsService.sendMessage(
          process.env.FNS_TEMPLATE_OTP as string,
        data.phone,
        { otp: data.otpCode },
        notificationId,
      );
      return;
    }

    const requestBody = this.getBodyToSendZalo(name, data);

    if (!requestBody) {
      throw new BaseException(Errors.NOTIFICATION.FORMAT_BODY_TO_SEND_FAILED);
    }

    this.logger.info(`Using refresh token: ${this.tokens.refreshToken}`);
    this.loggerTerminal.debug(`Using refresh token: ${this.tokens.refreshToken}`);

    try {
      await this.ensureValidToken();

      const response = await firstValueFrom(
        this.httpService.post(
          ENDPOINTS.SEND_ZNS,
          requestBody,
          {
            headers: {
              'Content-Type': 'application/json',
              access_token: this.tokens.accessToken,
            },
          },
        ),
      );

      this.loggerTerminal.debug(`response: ${response}`);

      let status: NotificationStatus;
      switch (response.data.error) {
        case '0':
          this.loggerTerminal.debug('Zalo message sent successfully');
          this.logger.info('Zalo message sent successfully');
          status = NotificationStatus.SENT;
          break;
        case '-108':
          this.logger.error('Invalid phone number', requestBody.phone);
          status = NotificationStatus.FAILED;
          throw new BaseException(Errors.NOTIFICATION.INVALID_PHONE_NUMBER);
        case '-109':
          this.logger.error('Invalid zns template id', requestBody.template_id);
          status = NotificationStatus.FAILED;
          throw new BaseException(Errors.NOTIFICATION.INVALID_ZNS_TEMPLATE_ID);
        case '-137':
          this.logger.error('Failed to charge zalo zns');
          status = NotificationStatus.FAILED;
          throw new BaseException(Errors.NOTIFICATION.ZALO_ZNS_CHARGE_FAILED);
        default:
      }

      await this.notificationRepository.updateNotificationStatus(notificationId, status || NotificationStatus.SENT);
    } catch (error) {
      this.loggerTerminal.error(
        'Failed to send Zalo message:',
        error.response?.data || error.message,
      );
      this.logger.error(
        'Failed to send Zalo message:',
        error.response?.data || error.message,
      );
      await this.notificationRepository.updateNotificationStatus(notificationId, NotificationStatus.FAILED);
      throw new BaseException(Errors.NOTIFICATION.ZALO_SEND_OTP_FAILED);
    }
  }

  getBodyToSendZalo(name: string, data: any) {
    switch (name) {
      case ZALO_JOB_NAME.SEND_OTP: {
        const { phone, otpCode } = data;
        const body = {
          phone,
          template_id: ZNS_CARE_OTP_TEMPLATE_ID,
          template_data: {
            otp: otpCode,
          },
          tracking_id: ZNS_TRACKING_ID,
        };
        return body;
      }
      case ZALO_JOB_NAME.SEND_APPOINTMENT: {
        const {
          time, date, branchName, phone, customerName, customerId, appointmentId, nurseName,
        } = data;

        if (nurseName) {
          const body = {
            phone,
            template_id: ZNS_CARE_APPOINTMENT_WITH_NURSE_TEMPLATE_ID,
            template_data: {
              time,
              date,
              branch_name: branchName,
              customer_name: customerName,
              customer_id: customerId,
              nurse_name: nurseName,
              reservation_hold_time: '<5P',
            },
            tracking_id: ZNS_TRACKING_ID,
          };
          return body;
        }
        const body = {
          phone,
          template_id: ZNS_CARE_APPOINTMENT_TEMPLATE_ID,
          template_data: {
            time,
            date,
            branch_name: branchName,
            customer_name: customerName,
            customer_id: customerId,
            appointment_id: appointmentId,
          },
          tracking_id: ZNS_TRACKING_ID,
        };
        return body;
      }
      case ZALO_JOB_NAME.SEND_SIGNATURE_WARNING: {
        const { date, phone } = data;
        const body = {
          phone,
          template_id: ZNS_CARE_SIGNATURE_WARNING_TEMPLATE_ID,
          template_data: {
            date,
          },
          tracking_id: ZNS_TRACKING_ID,
        };
        return body;
      }
      default:
        return null;
    }
  }

  async getAccessTokenByRefreshToken() {
    if (this.isRefreshing) {
      this.loggerTerminal.debug('Refresh token request is already in progress');
      return;
    }

    this.isRefreshing = true;

    const payload = querystring.stringify({
      refresh_token: this.tokens.refreshToken,
      app_id: this.zaloAppId,
      grant_type: ZaloGrantType.REFRESH_TOKEN,
    });

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          ENDPOINTS.ACCESS_TOKEN_BY_REFRESH_TOKEN,
          payload,
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              secret_key: this.zaloSecretKey,
            },
          },
        ),
      );

      const { data } = response;
      this.loggerTerminal.debug('Zalo refresh response:', data);
      this.logger.info('Zalo refresh response:', data);

      if (data?.error) {
        if (data.error === -14014) {
          this.logger.error('Invalid refresh token');
          throw new BaseException(Errors.NOTIFICATION.INVALID_REFRESH_TOKEN);
        }

        this.logger.error(`Error refreshing token: ${data.error}`);
        return;
      }

      const expiredAt = new Date(Date.now() + Number(data?.expires_in || 90000) * 1000);

      this.logger.info(`Get access token successfully, new refresh token: ${data.refresh_token}`);

      const newToken = await this.zaloRepository.createRefreshToken({
        platformId: PLATFORM_ID,
        refreshToken: data.refresh_token,
        accessToken: data.access_token,
        expiredAt,
      });

      this.tokens = {
        accessToken: newToken.accessToken,
        refreshToken: newToken.refreshToken,
        expiredAt,
      };

      this.logger.info('Refresh token stored in db successfully');
      this.loggerTerminal.debug('Zalo tokens refreshed successfully');
    } catch (error) {
      this.loggerTerminal.error(
        'Failed to refresh Zalo tokens:',
        error.response?.data || error.message,
      );
      this.logger.error(
        'Failed to refresh Zalo tokens:',
        error.response?.data || error.message,
      );

      throw new BaseException(
        Errors.NOTIFICATION.ZALO_INIT_ACCESS_TOKEN_BY_REFRESH_TOKEN_FAILED,
      );
    } finally {
      this.isRefreshing = false;
    }
  }

  async ensureValidToken() {
    const tokenNearExpiry = this.tokens?.expiredAt &&
      this.tokens.expiredAt.getTime() - Date.now() < 15 * 60 * 1000;

    if (!this.tokens.accessToken || tokenNearExpiry) {
      this.loggerTerminal.debug('Zalo tokens near expiry, refreshing');
      this.logger.info('Zalo tokens near expiry, refreshing');
      await this.getAccessTokenByRefreshToken();
    }
  }

  async initializeTokens() {
    const refreshToken = await this.zaloRepository.findNewestRefreshToken(PLATFORM_ID);

    if (refreshToken) {
      this.tokens.refreshToken = refreshToken.refreshToken;
      this.tokens.accessToken = refreshToken.accessToken;
      this.tokens.expiredAt = refreshToken.expiredAt;
      this.loggerTerminal.debug('Zalo tokens initialized with refresh token', refreshToken.refreshToken);
      this.logger.info('Zalo tokens initialized with refresh token', refreshToken.refreshToken);
    } else {
      this.loggerTerminal.error('Zalo tokens initialized without refresh token');
      this.logger.error('Zalo tokens initialized without refresh token');
      await this.getAccessTokenByRefreshToken();
    }
  }

  async initializeTokensUsingAuthCode(code: string, codeVerifier: string): Promise<string | null> {
    try {
      const data = querystring.stringify({
        code,
        app_id: this.zaloAppId,
        grant_type: ZaloGrantType.AUTHORIZATION_CODE,
        code_verifier: codeVerifier,
      });

      const response = await firstValueFrom(
        this.httpService.post(
          ENDPOINTS.ACCESS_TOKEN_BY_ZALO_CODE,
          data,
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              secret_key: this.zaloSecretKey,
            },
          },
        ),
      );

      const refreshToken = await this.zaloRepository.findNewestRefreshToken(PLATFORM_ID);

      this.logger.info(`Refresh token in database: ${refreshToken?.refreshToken}`);
      this.tokens = {
        accessToken: response?.data?.access_token,
        expiredAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        refreshToken: null,
      };

      if (response?.data?.refresh_token) {
        this.loggerTerminal.debug(`New refresh token by authorization code: ${response?.data?.refresh_token}`);
        this.logger.info(`New refresh token by authorization code: ${response?.data?.refresh_token}`);
        await this.zaloRepository.createRefreshToken({
          platformId: PLATFORM_ID,
          refreshToken: response.data.refresh_token,
        });
        this.tokens.refreshToken = response?.data?.refresh_token;
      } else {
        this.loggerTerminal.debug(`Using old refresh token: ${refreshToken?.refreshToken}`);
        this.logger.info(`Using old refresh token: ${refreshToken?.refreshToken}`);
        this.tokens.refreshToken = refreshToken?.refreshToken;
      }

      this.loggerTerminal.debug('Zalo Care OA tokens initialized successfully');
      this.logger.info('Zalo Care OA tokens initialized successfully');

      return response?.data?.access_token || null;
    } catch (error) {
      this.loggerTerminal.error(
        'Failed to initialize Zalo Care OA tokens:',
        error.response?.data || error.message,
      );
      this.logger.error(
        'Failed to initialize Zalo Care OA tokens:',
        error.response?.data || error.message,
      );
      return null;
    }
  }

  async createAuthRequest(): Promise<{ redirectUrl: string; codeVerifier: string; state: string }> {
    // This method will be called from service with cacheManager
    // Return empty for now, actual implementation in service
    return { redirectUrl: '', codeVerifier: '', state: '' };
  }

  getAppId(): string {
    return this.zaloAppId;
  }

  getSecretKey(): string {
    return this.zaloSecretKey;
  }
}

