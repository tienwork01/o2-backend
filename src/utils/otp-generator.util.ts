import { OTP_CODE_LENGTH } from '@n-constants';

export const generateOtpCode = () => {
  const maxNumber = 10 ** OTP_CODE_LENGTH - 1;
  const randomNumber = Math.floor(Math.random() * (maxNumber + 1));

  const otp = randomNumber.toString().padStart(OTP_CODE_LENGTH, '0');
  return otp;
};
