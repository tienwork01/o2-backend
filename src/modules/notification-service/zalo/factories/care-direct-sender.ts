import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { NotificationStatus } from '@prisma/client';
import { logger } from '@n-utils';
import { NotificationRepository } from '../../notifications/notification.repository';
import { IZaloSender, ZaloChannelType } from './zalo-fns-sender.interface';

/**
 * Direct API Sender for CARE channel (O2 skin chăm sóc khách hàng - other messages)
 * Connects directly to Zalo API without FNS service
 */
@Injectable()
export class CareDirectSender implements IZaloSender {
  private readonly loggerTerminal = new Logger('CareDirectSender');
  private readonly logger = logger({
    infoFile: 'notification-zalo-care-direct-info.log',
    errorFile: 'notification-zalo-care-direct-error.log',
  });

  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiresAt: Date | null = null;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly notificationRepository: NotificationRepository,
  ) { }

  getChannelType(): ZaloChannelType {
    return ZaloChannelType.CARE;
  }

  getAppId(): string {
    return this.configService.get('app.zaloCskhAppId') || process.env.ZALO_CSKH_APP_ID || '';
  }

  getSecretKey(): string {
    return this.configService.get('app.zaloCskhSecretKey') || process.env.ZALO_CSKH_SECRET_KEY || '';
  }

  /**
   * Initialize tokens on module startup
   */
  async initializeTokens(): Promise<void> {
    this.loggerTerminal.log('Initializing CARE Zalo OA tokens...');
    this.logger.info('Initializing CARE Zalo OA tokens...');

    try {
      await this.ensureValidToken();
      this.loggerTerminal.log('CARE Zalo OA tokens initialized successfully');
      this.logger.info('CARE Zalo OA tokens initialized successfully');
    } catch (error) {
      this.loggerTerminal.error('Failed to initialize CARE Zalo OA tokens:', error);
      this.logger.error('Failed to initialize CARE Zalo OA tokens', { error });
      throw error;
    }
  }

  /**
   * Ensure token is valid, refresh if needed
   */
  async ensureValidToken(): Promise<void> {
    // Check if token exists and is not expired
    if (this.accessToken && this.tokenExpiresAt && this.tokenExpiresAt > new Date()) {
      this.loggerTerminal.debug('CARE Zalo OA token is still valid');
      return;
    }

    // Token expired or doesn't exist, need to refresh
    this.loggerTerminal.log('CARE Zalo OA token expired or missing, refreshing...');
    this.logger.info('CARE Zalo OA token expired or missing, refreshing...');

    try {
      if (this.refreshToken) {
        // Use refresh token to get new access token
        await this.refreshAccessToken();
      } else {
        // No refresh token, need to get new tokens via OAuth
        // This should be done via OAuth callback flow
        this.loggerTerminal.warn('No refresh token available for CARE OA. OAuth flow required.');
        this.logger.warn('No refresh token available for CARE OA. OAuth flow required.');
        throw new Error('No refresh token available. Please complete OAuth flow first.');
      }
    } catch (error) {
      this.loggerTerminal.error('Failed to refresh CARE Zalo OA token:', error);
      this.logger.error('Failed to refresh CARE Zalo OA token', { error });
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  private async refreshAccessToken(): Promise<void> {
    const appId = this.getAppId();
    const secretKey = this.getSecretKey();

    if (!appId || !secretKey || !this.refreshToken) {
      throw new Error('CARE Zalo OA configuration is missing');
    }

    const url = 'https://oauth.zalo.me/v4/oa/access_token';
    const params = {
      grant_type: 'refresh_token',
      refresh_token: this.refreshToken,
      app_id: appId,
      app_secret: secretKey,
    };

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, { params }),
      );

      if (response.data?.access_token) {
        this.accessToken = response.data.access_token;
        this.refreshToken = response.data.refresh_token || this.refreshToken;
        // Token expires in response.data.expires_in seconds
        const expiresIn = response.data.expires_in || 3600;
        this.tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);

        this.loggerTerminal.log('CARE Zalo OA token refreshed successfully');
        this.logger.info('CARE Zalo OA token refreshed successfully', {
          expiresAt: this.tokenExpiresAt,
        });
      } else {
        throw new Error('Failed to refresh token: Invalid response');
      }
    } catch (error) {
      this.loggerTerminal.error('Error refreshing CARE Zalo OA token:', error);
      this.logger.error('Error refreshing CARE Zalo OA token', { error });
      throw error;
    }
  }

  /**
   * Send message via direct Zalo API
   */
  async sendMessage(
    templateId: string,
    phone: string,
    data: Record<string, string>,
    notificationId?: number,
  ): Promise<void> {
    // Ensure token is valid before sending
    await this.ensureValidToken();

    if (!this.accessToken) {
      throw new Error('CARE Zalo OA access token is not available');
    }

    const url = `https://openapi.zalo.me/v3.0/oa/message/template`;

    const payload = {
      phone,
      template_id: templateId,
      template_data: data,
    };

    const headers = {
      'Content-Type': 'application/json',
      'access_token': this.accessToken,
    };

    try {
      this.loggerTerminal.debug(`Sending CARE direct message to ${phone} with template ${templateId}`);
      this.logger.info(`Sending CARE direct message`, { phone, templateId, data });

      const response = await firstValueFrom(
        this.httpService.post(url, payload, { headers }),
      );

      const isSuccess = response.data?.error === 0;

      if (notificationId) {
        await this.notificationRepository.updateNotificationStatus(
          notificationId,
          isSuccess ? NotificationStatus.SENT : NotificationStatus.FAILED,
        );
      }

      if (isSuccess) {
        this.loggerTerminal.log(`CARE direct message sent successfully to ${phone}`);
        this.logger.info(`CARE direct message sent successfully`, { phone, templateId, response: response.data });
      } else {
        throw new Error(`Failed to send message: ${JSON.stringify(response.data)}`);
      }
    } catch (error) {
      this.loggerTerminal.error('Error sending CARE direct message', error);
      this.logger.error('Error sending CARE direct message', { phone, templateId, error });

      const anyError = error as any;
      if (anyError?.response) {
        this.loggerTerminal.error(
          'CARE DIRECT ERROR RESPONSE →',
          anyError.response.status,
          anyError.response.data,
        );
        this.logger.error(
          `CARE DIRECT ERROR RESPONSE: ${JSON.stringify({
            status: anyError.response.status,
            data: anyError.response.data,
          })}`,
        );
      }

      if (notificationId) {
        await this.notificationRepository.updateNotificationStatus(
          notificationId,
          NotificationStatus.FAILED,
        );
      }

      throw error;
    }
  }

  /**
   * Set tokens (called after OAuth callback)
   */
  setTokens(accessToken: string, refreshToken: string, expiresIn: number): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);
    this.loggerTerminal.log('CARE Zalo OA tokens set successfully');
    this.logger.info('CARE Zalo OA tokens set successfully');
  }
}

