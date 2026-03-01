import { CACHE_CONSTANT, COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { HttpService } from '@nestjs/axios';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Cache } from 'cache-manager';
import moment from 'moment-timezone';
import { catchError, firstValueFrom } from 'rxjs';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { logger } from '@n-utils';
import { CallResponse } from './dto/result-caresoft.dto';

@Injectable()
export class CaresoftService {
  private readonly apiAccessToken: string;

  private readonly callApiUrl: string;

  private readonly apiUrl: string;

  private readonly c2cApiUrl: string;

  private readonly apiDomain: string;

  private readonly logger = logger({
    infoFile: 'caresoft-info.log',
    errorFile: 'caresoft-error.log',
  });

  constructor(
    private readonly jwtService: JwtService,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @InjectQueue('force-update-caresoft') private caresoftQueue: Queue,
    @InjectQueue('update-record-caresoft') private updateRecordQueue: Queue,
  ) {
    this.apiAccessToken = this.configService.get<string>('CARESOFT_API_ACCESS_TOKEN');
    this.callApiUrl = this.configService.get<string>('CARESOFT_CALL_API_URL');
    this.c2cApiUrl = this.configService.get<string>('CARESOFT_C2C_API_URL');
    this.apiUrl = this.configService.get<string>('CARESOFT_API_URL');
    this.apiDomain = this.configService.get<string>('CARESOFT_API_DOMAIN');
  }

  async getOrCreateToken(agentId: string) {
    const cachedToken = await this.cacheManager.get(`${CACHE_CONSTANT.CARESOFT_TOKEN}${agentId}`);
    if (cachedToken) {
      return cachedToken as string;
    }

    const newToken = await this.createToken(agentId);
    return newToken;
  }

  private async createToken(agentId: string) {
    const expiryDate = moment().add(COMMON_CONSTANT.EXPIRED_TOKEN_CARESOFT, 'days').format('YYYY-MM-DD HH:mm:ss');
    const payload = {
      ipphone: agentId,
      expired: expiryDate,
    };
    const token = await this.jwtService.signAsync(payload, {
      noTimestamp: true,
    });

    await this.cacheManager.set(
      `${CACHE_CONSTANT.CARESOFT_TOKEN}${agentId}`,
      token,
      COMMON_CONSTANT.EXPIRED_TOKEN_CARESOFT * 24 * 60 * 60 * 1000,
    );

    return token;
  }

  private isTokenValid(token: string): boolean {
    try {
      const decodedToken = this.jwtService.verify(token);
      const expirationTime = moment(decodedToken.expired);
      return moment().isBefore(expirationTime);
    } catch {
      return false;
    }
  }

  async login(agentId: string) {
    const token = await this.getOrCreateToken(agentId);

    if (this.isTokenValid(token)) {
      return { token };
    }

    const result = await firstValueFrom(
      this.httpService.post('https://capi.caresoft.vn/o2skin/thirdParty/login', { token }).pipe(
        catchError(() => {
          throw new BaseException(Errors.DEFAULT);
        }),
      ),
    );

    return {
      token,
      user: result.data?.user,
    };
  }

  async loginToVoiceApi(agentId: string) {
    const token = await this.getOrCreateToken(agentId);

    const result = await firstValueFrom(
      this.httpService.post(`${this.callApiUrl}/${this.apiDomain}/thirdParty/login`, { token }).pipe(
        catchError(() => {
          throw new BaseException(Errors.DEFAULT);
        }),
      ),
    );

    return {
      token,
      user: result.data?.user,
    };
  }

  async getCallByCallId(callId: string) {
    const responese = await firstValueFrom(
      this.httpService.get<CallResponse>(`${this.callApiUrl}/${this.apiDomain}/api/v1/calls?call_id=${callId}`, {
        headers: {
          Authorization: `Bearer ${this.apiAccessToken}`,
        },
      }).pipe(
        catchError((error) => {
          this.logger.error(error);
          throw new BaseException(Errors.DEFAULT);
        }),
      ),
    );
    const { calls } = responese.data;

    if (calls.length === 1) {
      return calls?.[0];
    }
    return null;
  }

  async getLinkCallByPhone(agentId: string, phoneNo: string) {
    const token = await this.getOrCreateToken(agentId);
    return `${this.c2cApiUrl}/${this.apiDomain}/c2call?token=${token}&number=${phoneNo}`;
  }

  async addToForceUpdateQueue(jobData: { type: string, data: any }) {
    await this.caresoftQueue.add(jobData.type, jobData.data, {
      attempts: 3,
      delay: 30000,
    });
  }

  async addToUpdateRecordQueue(jobData: { type: string, data: any }) {
    await this.updateRecordQueue.add(jobData.type, jobData.data, {
      attempts: 3,
      delay: 45000,
    });
  }
}
