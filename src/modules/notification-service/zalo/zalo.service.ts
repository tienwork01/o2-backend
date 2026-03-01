import {
  ENDPOINTS, Errors, ZALO_JOB_NAME, QUEUE_NAME,
} from '@n-constants';
import { COMMON_CONSTANT } from '@n-constants/common.constant';
import { BaseException } from '@n-exceptions';
import { generateCode, logger, makePaginationResponse } from '@n-utils';
import { formatPhoneNumberToSendSMS } from '@n-utils/format-phone.util';
import { InjectQueue } from '@nestjs/bullmq';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  Inject,
  Injectable, Logger, OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { Queue } from 'bullmq';
import { Cache } from 'cache-manager';
import { createHash, randomBytes } from 'crypto';
import { firstValueFrom } from 'rxjs';
import { NotificationRepository } from '../notifications/notification.repository';
import { ISenderStrategy } from '../strategies/sender.strategy';
import { ZaloRepository } from './zalo.repository';
import { ZaloFnsSenderFactory } from './factories/zalo-fns-sender.factory';
import { ZaloChannelType } from './factories/zalo-fns-sender.interface';
import { ZaloTemplateBuilderService } from './services/zalo-template-builder.service';
import { FilterZaloOaDto } from './dto/filter-zalo-oa.dto';

@Injectable()
export class ZaloService implements OnModuleInit, ISenderStrategy {
  private readonly loggerTerminal = new Logger('NotificationService');

  private readonly logger = logger({
    infoFile: 'notification-zalo-info.log',
    errorFile: 'notification-zalo-error.log',
  });

  private backendUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly zaloRepository: ZaloRepository,
    @InjectQueue(QUEUE_NAME.ZALO) private zaloQueue: Queue,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly notificationRepository: NotificationRepository,
    private readonly zaloFnsSenderFactory: ZaloFnsSenderFactory,
    private readonly templateBuilder: ZaloTemplateBuilderService,
    private readonly httpService: HttpService,
  ) {
    this.backendUrl = this.configService.get('app.backendUrl');
  }

  async onModuleInit() {
    const isFnsMode = this.zaloFnsSenderFactory.isFnsMode();

    if (isFnsMode) {
      // FNS service doesn't require token initialization
      this.loggerTerminal.log('ZaloService initialized with FNS senders');
      this.logger.info('ZaloService initialized with FNS senders');
    } else {
      // Direct API mode requires token initialization
      if (process.env.PROCESSOR_INSTANCE_ZALO === 'true') {
        this.loggerTerminal.log('ZaloService initialized with Direct API senders, initializing tokens...');
        this.logger.info('ZaloService initialized with Direct API senders, initializing tokens...');

        try {
          const otpSender = this.zaloFnsSenderFactory.getSender(ZaloChannelType.OTP);
          const careSender = this.zaloFnsSenderFactory.getSender(ZaloChannelType.CARE);

          await Promise.all([
            otpSender.initializeTokens?.() || Promise.resolve(),
            careSender.initializeTokens?.() || Promise.resolve(),
          ]);

          this.loggerTerminal.log('ZaloService tokens initialized successfully');
          this.logger.info('ZaloService tokens initialized successfully');
        } catch (error) {
          this.loggerTerminal.error('Failed to initialize ZaloService tokens:', error);
          this.logger.error('Failed to initialize ZaloService tokens', { error });
          // Don't throw, allow service to start but tokens will need to be initialized later
        }
      }
    }
  }

  /**
   * Handle daily token expiry check (runs at 8 AM)
   * Only used in Direct API mode
   */
  async handleTokenExpiryCheck() {
    const isFnsMode = this.zaloFnsSenderFactory.isFnsMode();

    if (isFnsMode) {
      this.loggerTerminal.log('Token expiry check skipped (FNS mode)');
      this.logger.info('Token expiry check skipped (FNS mode)');
      return;
    }

    this.loggerTerminal.log('Starting daily Zalo token expiry check at 8 AM');
    this.logger.info('Starting daily Zalo token expiry check at 8 AM');

    try {
      // Check tokens for both OTP and CARE OAs
      const otpSender = this.zaloFnsSenderFactory.getSender(ZaloChannelType.OTP);
      const careSender = this.zaloFnsSenderFactory.getSender(ZaloChannelType.CARE);

      await Promise.all([
        this.checkTokenExpiry(otpSender, 'OTP'),
        this.checkTokenExpiry(careSender, 'CARE'),
      ]);

      this.loggerTerminal.log('Daily Zalo token expiry check completed successfully');
      this.logger.info('Daily Zalo token expiry check completed successfully');
    } catch (error) {
      this.loggerTerminal.error('Error during daily token check:', error);
      this.logger.error('Error during daily token check', { error });
    }
  }

  /**
   * Check token expiry for a specific sender
   */
  private async checkTokenExpiry(sender: any, channelName: string) {
    this.loggerTerminal.log(`Checking ${channelName} OA tokens...`);
    this.logger.info(`Checking ${channelName} OA tokens...`);

    if (sender.ensureValidToken) {
      await sender.ensureValidToken();
      this.loggerTerminal.log(`${channelName} OA tokens are valid`);
      this.logger.info(`${channelName} OA tokens are valid`);
    } else {
      this.loggerTerminal.warn(`${channelName} OA sender does not support token management`);
      this.logger.warn(`${channelName} OA sender does not support token management`);
    }
  }

  async getZaloOaList(platformId: number, filter: FilterZaloOaDto) {
    const {
      page,
      pageSize,
      isActive,
      search,
    } = filter;

    const p = page ?? COMMON_CONSTANT.DEFAULT_PAGE;
    const ps = pageSize ?? COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset = ps * (p - 1);
    const limit = ps;

    const total = await this.zaloRepository.countZaloAccounts(platformId, isActive, search);
    const data = await this.zaloRepository.findZaloAccounts(platformId, offset, limit, isActive, search);

    return makePaginationResponse(data, p, ps, total);
  }

  public async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }) {
    const phone = formatPhoneNumberToSendSMS(data.phone);
    await this.addToQueue(ZALO_JOB_NAME.SEND_OTP, { phone, otpCode });
  }

  public async sendSignatureWarning(date: string, data: { phone: string }) {
    const phone = formatPhoneNumberToSendSMS(data.phone);
    await this.addToQueue(ZALO_JOB_NAME.SEND_SIGNATURE_WARNING, { date, phone });
  }

  public async sendAppointmentToCustomer(data: {
    notificationId: number;
    phone: string;
    date: string;
    time: string;
    branchName: string;
    nurseName: string;
    doctorName: string;
    hasDoctor: boolean;
    hasNurse: boolean;
    customerName: string;
    service?: string;
  }) {
    const { phone, ...rest } = data;
    const formattedPhone = formatPhoneNumberToSendSMS(phone);
    await this.addToQueue(ZALO_JOB_NAME.SEND_APPOINTMENT, { phone: formattedPhone, ...rest });
  }

  public async sendReminderCheckupToCustomer(data: {
    notificationId: number;
    phone: string;
    customerName: string;
    date: string;
  }) {
    const { phone, ...rest } = data;
    const formattedPhone = formatPhoneNumberToSendSMS(phone);
    await this.addToQueue(ZALO_JOB_NAME.SEND_REMINDER_CHECKUP, { phone: formattedPhone, ...rest });
  }

  private async addToQueue(jobName: string, data: any) {
    const job = await this.zaloQueue.add(jobName, data);
    return job;
  }

  /**
   * Send Zalo notification
   * Supports both FNS and Direct API modes based on ZALO_USE_FNS environment variable
   * Uses Factory pattern to determine the correct sender (OTP or CARE)
   */
  public async sendZalo(name: string, notificationId: number, data: any) {
    // Determine channel type based on job name
    const channelType = this.zaloFnsSenderFactory.determineChannelType(name);

    // Get template configuration
    const templateConfig = this.templateBuilder.getTemplateForJob(name, data);
    if (!templateConfig) {
      throw new BaseException(Errors.NOTIFICATION.FORMAT_BODY_TO_SEND_FAILED);
    }

    // Get the appropriate FNS sender using Factory
    const sender = this.zaloFnsSenderFactory.getSender(channelType);

    // Send message via FNS
    await sender.sendMessage(
      templateConfig.templateId,
      data.phone,
      templateConfig.data,
      notificationId,
    );
  }

  /**
   * Create auth request for Zalo OAuth
   * Only used in Direct API mode (when ZALO_USE_FNS=false)
   * FNS mode doesn't require OAuth
   */
  async createAuthRequest(channelType: ZaloChannelType = ZaloChannelType.OTP) {
    const sender = this.zaloFnsSenderFactory.getSender(channelType);
    const appId = sender.getAppId();

    const codeVerifier = this.generateCodeVerifier();
    const codeChallenge = this.generateCodeChallenge(codeVerifier);
    const state = generateCode(COMMON_CONSTANT.ZALO_STATE_PREFIX);

    // Store codeVerifier and channelType in cache with state as key
    await this.cacheManager.set(state, { codeVerifier, channelType }, { ttl: 24 * 60 * 60 }); // 24 hour

    const redirectUri = encodeURIComponent(`${this.backendUrl}/zalo/callback`);

    const redirectUrl = `${ENDPOINTS.ZALO_GET_OAUTH_CODE}?app_id=${appId}&redirect_uri=${redirectUri}&code_challenge=${codeChallenge}&state=${state}`;

    return { redirectUrl };
  }

  /**
   * Handle OAuth callback
   * Only used in Direct API mode (when ZALO_USE_FNS=false)
   * FNS mode doesn't require OAuth
   */
  async handleCallback(code: string, state: string) {
    const isFnsMode = this.zaloFnsSenderFactory.isFnsMode();

    if (isFnsMode) {
      this.loggerTerminal.log('OAuth callback received, but FNS mode doesn\'t require OAuth');
      this.logger.info('OAuth callback received, but FNS mode doesn\'t require OAuth', { code, state });
      return { success: true };
    }

    // Direct API mode - handle OAuth callback
    const cachedData = await this.cacheManager.get<{ codeVerifier: string; channelType: ZaloChannelType }>(state);
    if (!cachedData || !cachedData.codeVerifier) {
      throw new BaseException(Errors.NOTIFICATION.INVALID_OR_EXPIRED_ZALO_STATE);
    }

    await this.cacheManager.del(state);

    const { codeVerifier, channelType } = cachedData;
    const sender = this.zaloFnsSenderFactory.getSender(channelType);

    // Exchange authorization code for tokens
    const appId = sender.getAppId();
    const secretKey = sender.getSecretKey?.();

    if (!appId || !secretKey) {
      throw new BaseException(Errors.NOTIFICATION.FORMAT_BODY_TO_SEND_FAILED);
    }

    const redirectUri = encodeURIComponent(`${this.backendUrl}/zalo/callback`);
    const tokenUrl = 'https://oauth.zalo.me/v4/oa/access_token';

    try {
      const tokenResponse = await firstValueFrom(
        this.httpService.get(tokenUrl, {
          params: {
            grant_type: 'authorization_code',
            code,
            code_verifier: codeVerifier,
            app_id: appId,
            app_secret: secretKey,
            redirect_uri: redirectUri,
          },
        }),
      );

      if (tokenResponse.data?.access_token) {
        // Set tokens in sender
        if ('setTokens' in sender && typeof sender.setTokens === 'function') {
          sender.setTokens(
            tokenResponse.data.access_token,
            tokenResponse.data.refresh_token,
            tokenResponse.data.expires_in || 3600,
          );
        }

        this.loggerTerminal.log(`${channelType} Zalo OA tokens obtained successfully`);
        this.logger.info(`${channelType} Zalo OA tokens obtained successfully`);

        return { success: true };
      } else {
        throw new Error('Failed to obtain tokens: Invalid response');
      }
    } catch (error) {
      this.loggerTerminal.error('Error handling OAuth callback:', error);
      this.logger.error('Error handling OAuth callback', { error });
      throw error;
    }
  }

  private generateCodeVerifier(): string {
    return randomBytes(32).toString('base64url');
  }

  private generateCodeChallenge(verifier: string): string {
    const hash = createHash('sha256').update(verifier).digest();
    return Buffer.from(hash).toString('base64url');
  }
}
