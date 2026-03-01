/* eslint-disable no-console */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { logger } from '@n-utils';
import { GMAIL_REDIRECT_URL, EMAIL_JOB_NAME, QUEUE_NAME } from '@n-constants';
import { ISenderStrategy } from '../strategies/sender.strategy';

@Injectable()
export class EmailService implements OnModuleInit, ISenderStrategy {
  private readonly loggerTerminal = new Logger('NotificationService');

  private readonly logger = logger({
    infoFile: 'notification-email-info.log',
    errorFile: 'notification-email-error.log',
  });

  private oauth2Client: OAuth2Client;

  private gmail: any;

  constructor(
    private configService: ConfigService,
    @InjectQueue(QUEUE_NAME.EMAIL) private emailQueue: Queue,
  ) {}

  async onModuleInit() {
    try {
      if (process.env.PROCESSOR_INSTANCE_GMAIL === 'true') {
        // Initialize OAuth2 client
        this.oauth2Client = new google.auth.OAuth2(
          this.configService.get('app.gmailClientId'),
          this.configService.get('app.gmailClientSecret'),
          GMAIL_REDIRECT_URL,
        );

        // Set credentials including refresh token
        this.oauth2Client.setCredentials({
          refresh_token: this.configService.get('app.gmailRefreshToken'),
        });

        // Get new access token
        const tokens = await this.oauth2Client.refreshAccessToken();
        this.oauth2Client.setCredentials(tokens.credentials);

        // Initialize Gmail service
        this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

        this.logger.info('Gmail service initialized successfully');
        this.loggerTerminal.debug('Gmail service initialized successfully');
      }
    } catch (error) {
      this.logger.error('Failed to initialize Gmail service:', error);
      this.loggerTerminal.error('Failed to initialize Gmail service:', error);
      throw error;
    }
  }

  public async sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }) {
    await this.addToQueue(EMAIL_JOB_NAME.SEND_OTP, { email: data.email, otpCode });
  }

  public async sendSignatureWarning(date: string, data: { email: string }) {
    await this.addToQueue(EMAIL_JOB_NAME.SEND_SIGNATURE_WARNING, { date, email: data.email });
  }

  private async addToQueue(jobName: string, data: any) {
    await this.emailQueue.add(jobName, data);
  }

  public async sendEmailInMobile(name: string, data: any) {
    switch (name) {
      case EMAIL_JOB_NAME.SEND_OTP: {
        const { email, otpCode } = data;

        const subject = '[O2 SKIN] Xác thực OTP';
        const content = `
        <p>Mã OTP của bạn là: <strong>${otpCode}</strong></p>
        <p>Vui lòng không chia sẻ mã OTP với bất kỳ ai.</p>
          `;
        await this.sendEmail(email, subject, content);
        break;
      }
      case EMAIL_JOB_NAME.SEND_SIGNATURE_WARNING: {
        const { date, email } = data;

        const subject = '[O2 SKIN] Thông báo chữ ký số sắp hết hạn';
        const content = `
        <p>Chữ ký số của bạn sẽ hết hạn vào ngày ${date}. Vui lòng cập nhật lại chữ ký số trong thời gian sớm nhất.</p>
        `;
        await this.sendEmail(email, subject, content);
        break;
      }
      default:
        break;
    }
  }

  private async sendEmail(to: string, subject: string, content: string) {
    try {
      this.loggerTerminal.debug(`Sending email to: ${to} with message: ${content}`);
      this.logger.info(`Sending email to: ${to} with message: ${content}`);

      // Encode email content
      const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
      const messageParts = [
        `From: ${this.configService.get('app.gmailUser')}`,
        `To: ${to}`,
        'Content-Type: text/html; charset=utf-8',
        'MIME-Version: 1.0',
        `Subject: ${utf8Subject}`,
        '',
        content,
      ];
      const message = messageParts.join('\n');
      const encodedMessage = Buffer.from(message)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      // Send email
      const result = await this.gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedMessage,
        },
      });

      this.loggerTerminal.debug('Email sent successfully:', result.data);
      this.logger.info('Email sent successfully:', result.data);
      return true;
    } catch (error) {
      this.loggerTerminal.error('Error sending email:', error);
      this.logger.error('Error sending email:', error);
      throw error;
    }
  }
}
