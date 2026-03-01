import { Injectable } from '@nestjs/common';
import { ZALO_JOB_NAME } from '@n-constants';

/**
 * Service for building FNS template data for different notification types
 */
@Injectable()
export class ZaloTemplateBuilderService {
  // FNS Template IDs
  private readonly FNS_TEMPLATE_IDS = {
    HAS_DOCTOR_HAS_NURSE: '10306',
    HAS_DOCTOR_NO_NURSE: '10307',
    NO_DOCTOR_NO_NURSE: '10305',
    NO_DOCTOR_HAS_NURSE: '10304',
    REMIND_CHECKUP: '10385',
    OTP: '10201',
  };

  /**
   * Build template data for OTP
   */
  buildOtpTemplate(otpCode: string): { templateId: string; data: Record<string, string> } {
    return {
      templateId: this.FNS_TEMPLATE_IDS.OTP,
      data: { otp: otpCode },
    };
  }

  /**
   * Build template data for appointment notification
   */
  buildAppointmentTemplate(data: {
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
  }): { templateId: string; data: Record<string, string> } {
    const { date, time, branchName, customerName, doctorName, nurseName, hasDoctor, hasNurse, service } = data;
    const formattedDateTime = time && date ? `${time} ${date}` : date;

    let templateId: string;
    let templateData: Record<string, string>;

    if (hasDoctor && hasNurse) {
      templateId = this.FNS_TEMPLATE_IDS.HAS_DOCTOR_HAS_NURSE;
      templateData = {
        Ho_va_ten_1: customerName,
        sdt: data.phone,
        Thoi_gian_ngay_thang_nam: formattedDateTime,
        chi_nhanh: branchName,
        Kham_bac_si_va_cham_soc_da: service || '',
        Ho_va_ten_2: doctorName,
        Ho_va_ten_3: nurseName,
      };
    } else if (hasDoctor && !hasNurse) {
      templateId = this.FNS_TEMPLATE_IDS.HAS_DOCTOR_NO_NURSE;
      templateData = {
        Ho_va_ten_1: customerName,
        sdt: data.phone,
        Chi_nhanh: branchName,
        Thoi_gian_ngay_thang_nam: formattedDateTime,
        Kham_bac_si_va_cham_soc_da: service || '',
        Ho_va_ten_2: doctorName,
      };
    } else if (!hasDoctor && hasNurse) {
      templateId = this.FNS_TEMPLATE_IDS.NO_DOCTOR_HAS_NURSE;
      templateData = {
        Ho_va_ten: customerName,
        sdt: data.phone,
        Thoi_gian_ngay_thang_nam: formattedDateTime,
        Chi_nhanh: branchName,
        Kham_bac_si_va_cham_soc_da: service || '',
        Ho_va_ten_2: nurseName,
      };
    } else {
      templateId = this.FNS_TEMPLATE_IDS.NO_DOCTOR_NO_NURSE;
      templateData = {
        Ho_va_ten: customerName,
        sdt: data.phone,
        Thoi_gian_ngay_thang_nam: formattedDateTime,
        chi_nhanh: branchName,
        Kham_bac_si_va_cham_soc_da: service || '',
      };
    }

    return { templateId, data: templateData };
  }

  /**
   * Build template data for reminder checkup notification
   */
  buildReminderCheckupTemplate(data: {
    phone: string;
    customerName: string;
    date: string;
  }): { templateId: string; data: Record<string, string> } {
    const { phone, customerName, date } = data;

    return {
      templateId: this.FNS_TEMPLATE_IDS.REMIND_CHECKUP,
      data: {
        Ho_ten_KH: customerName,
        SDT: phone,
        ngay_thang_nam: date,
      },
    };
  }

  /**
   * Build template data for signature warning
   */
  buildSignatureWarningTemplate(date: string): { templateId: string; data: Record<string, string> } {
    // Note: This template ID should be configured in constants
    return {
      templateId: '10386', // Placeholder - should be configured
      data: {
        ngay_het_han: date,
      },
    };
  }

  /**
   * Get template configuration for a job name
   */
  getTemplateForJob(jobName: string, jobData: any): { templateId: string; data: Record<string, string> } | null {
    switch (jobName) {
      case ZALO_JOB_NAME.SEND_OTP:
        return this.buildOtpTemplate(jobData.otpCode);
      case ZALO_JOB_NAME.SEND_APPOINTMENT:
        return this.buildAppointmentTemplate(jobData);
      case ZALO_JOB_NAME.SEND_REMINDER_CHECKUP:
        return this.buildReminderCheckupTemplate(jobData);
      case ZALO_JOB_NAME.SEND_SIGNATURE_WARNING:
        return this.buildSignatureWarningTemplate(jobData.date);
      default:
        return null;
    }
  }
}

