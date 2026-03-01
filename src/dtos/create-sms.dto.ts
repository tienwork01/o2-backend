export enum SMSNotificationType {
  APPOINTMENT_DUE = 'APPOINTMENT_DUE',
  REVIEW = 'REVIEW',
  OTP = 'OTP',
}

export class CreateSMSDto {
  receiverId: number;

  receiverName: string;

  receiverPhone: string;

  receiverEmail?: string;

  type: SMSNotificationType;
}

export class CreateSMSForOTPRequestDto
  extends CreateSMSDto {
  otp: string;
}
