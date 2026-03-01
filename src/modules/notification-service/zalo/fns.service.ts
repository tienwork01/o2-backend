import { logger } from '@n-utils';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { NotificationStatus } from '@prisma/client';
import { Injectable, Logger } from '@nestjs/common';
import { NotificationRepository } from '../notifications/notification.repository';
import { ZaloRepository } from './zalo.repository';

@Injectable()
export class FnsService {
  private readonly loggerTerminal = new Logger('FnsService');

  private readonly logger = logger({
    infoFile: 'fns-info.log',
    errorFile: 'fns-error.log',
  });

  // FNS Template IDs for appointment notifications
  private readonly FNS_TEMPLATE_IDS = {
    HAS_DOCTOR_HAS_NURSE: '10306',
    HAS_DOCTOR_NO_NURSE: '10307',
    NO_DOCTOR_NO_NURSE: '10305',
    NO_DOCTOR_HAS_NURSE: '10304',
    REMIND_CHECKUP: '10385',
    OTP: '10201',
  };

  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly httpService: HttpService,
    private readonly zaloRepository: ZaloRepository,
  ) { }

  async sendMessage(templateId: string, phone: string, data: Record<string, string>, notificationId?: number) {
    const {
      FNS_SEND_MESSAGE_ENDPOINT: url,
      FNS_APP_CSKH_ID: cskhAppId,
      FNS_SECRET_CSKH_KEY: cskhSecretKey,
      FNS_APP_OTP_ID: otpAppId,
      FNS_SECRET_OTP_KEY: otpSecretKey,
    } = process.env;

    const isOtpTemplate = templateId === this.FNS_TEMPLATE_IDS.OTP;
    const appId = isOtpTemplate ? otpAppId : cskhAppId;
    const appSecret = isOtpTemplate ? otpSecretKey : cskhSecretKey;

    const payload = {
      phone,
      template_id: templateId,
      template_data: data,
    };

    const headers = {
      'Content-Type': 'application/json',
      'app-id': appId,
      'secret-key': appSecret,
    };

  try {
    const response = await firstValueFrom(
      this.httpService.post(url, payload, { headers }),
    );

    const isSuccess = response.data?.code === 1;

    if (notificationId) {
      const result =
        await this.notificationRepository.updateNotificationStatus(
          notificationId,
          isSuccess ? NotificationStatus.SENT : NotificationStatus.FAILED,
        );

    }
  } catch (error) {
    this.loggerTerminal.error('Error sms', error);

    const anyError = error as any;
    if (anyError?.response) {
      this.loggerTerminal.error(
        'FNS ERROR RESPONSE →',
        anyError.response.status,
        anyError.response.data,
      );
      this.logger.error(
        `FNS ERROR RESPONSE: ${JSON.stringify({
          status: anyError.response.status,
          data: anyError.response.data,
        })}`,
      );
    }
  }
  }

  async sendAppointmentToCustomerFNS(notificationId: number, data: {
    phone: string;
    date: string;
    time: string;
    branchName: string;
    customerName: string;
    doctorName: string;
    nurseName: string;
    hasDoctor: boolean;
    hasNurse: boolean;
    service?: string;
  }) {
    const {
      phone, date, time, branchName, customerName, doctorName, nurseName, hasDoctor, hasNurse, service
    } = data;

    const formattedDateTime = time && date ? `${time} ${date}` : date;

    let templateId: string;
    let templateData: Record<string, string>;

    if (hasDoctor && hasNurse) {
      templateId = this.FNS_TEMPLATE_IDS.HAS_DOCTOR_HAS_NURSE;
      templateData = {
        Ho_va_ten_1: customerName,
        sdt: phone,
        Thoi_gian_ngay_thang_nam: formattedDateTime,
        chi_nhanh: branchName,
        Kham_bac_si_va_cham_soc_da: service,
        Ho_va_ten_2: doctorName,
        Ho_va_ten_3: nurseName,
      };
    } else if (hasDoctor && !hasNurse) {
      templateId = this.FNS_TEMPLATE_IDS.HAS_DOCTOR_NO_NURSE;
      templateData = {
        Ho_va_ten_1: customerName,
        sdt: phone,
        Chi_nhanh: branchName,
        Thoi_gian_ngay_thang_nam: formattedDateTime,
        Kham_bac_si_va_cham_soc_da: service,
        Ho_va_ten_2: doctorName,
      };
    } else if (!hasDoctor && hasNurse) {
      templateId = this.FNS_TEMPLATE_IDS.NO_DOCTOR_HAS_NURSE;
      templateData = {
        Ho_va_ten: customerName,
        sdt: phone,
        Thoi_gian_ngay_thang_nam: formattedDateTime,
        Chi_nhanh: branchName,
        Kham_bac_si_va_cham_soc_da: service,
        Ho_va_ten_2: nurseName,
      };
    } else {
      templateId = this.FNS_TEMPLATE_IDS.NO_DOCTOR_NO_NURSE;
      templateData = {
        Ho_va_ten: customerName,
        sdt: phone,
        Thoi_gian_ngay_thang_nam: formattedDateTime,
        chi_nhanh: branchName,
        Kham_bac_si_va_cham_soc_da: service,
      };
    }


    await this.sendMessage(templateId, phone, templateData, notificationId);
  }

  async sendReminderCheckupToCustomerFNS(notificationId: number, data: {
    phone: string;
    customerName: string;
    date: string;
  }) {
    const { phone, customerName, date } = data;

    const templateId = this.FNS_TEMPLATE_IDS.REMIND_CHECKUP;
    const templateData: Record<string, string> = {
      Ho_ten_KH: customerName,
      SDT: phone,
      ngay_thang_nam: date,
    };

    await this.sendMessage(templateId, phone, templateData, notificationId);
  }
}
