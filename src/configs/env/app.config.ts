import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT || '6000', 10),
  env: process.env.APP_ENV,
  clientUrl: process.env.CLIENT_URL,
  backendUrl: process.env.BACKEND_URL,
  enableSwagger: process.env.ENABLE_SWAGGER,
  enableCors: process.env.ENABLE_CORS,
  qrCodeTokenSecret: process.env.QR_CODE_TOKEN_SECRET,
  qrCodeTokenExpTime: '1d',
  // qrCodeTokenExpTime: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
  accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
  accessTokenExpTime: process.env.ACCESS_TOKEN_EXPIRATION_TIME,
  refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
  refreshTokenExpTime: process.env.REFRESH_TOKEN_EXPIRATION_TIME,

  certEncryptionSecret: process.env.CERT_ENCRYPTION_SECRET,
  pfxPassword: process.env.PFX_PASSWORD,

  CARESOFT_API_ACCESS_TOKEN: process.env.CARESOFT_API_ACCESS_TOKEN,
  CARESOFT_CALL_API_URL: process.env.CARESOFT_CALL_API_URL,
  CARESOFT_API_VOICE_ACCESS_TOKEN: process.env.CARESOFT_API_VOICE_ACCESS_TOKEN,
  CARESOFT_EXPIRATION_TIME: process.env.CARESOFT_EXPIRATION_TIME,
  CARESOFT_API_DOMAIN: process.env.CARESOFT_API_DOMAIN,
  CARESOFT_C2C_API_URL: process.env.CARESOFT_C2C_API_URL,
  CARESOFT_API_URL: process.env.CARESOFT_API_URL,

  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  awsRegion: process.env.AWS_REGION,
  awsS3PublicBucket: process.env.AWS_S3_BUCKET_NAME,
  uploadUrl: process.env.UPLOAD_URL,

  processorInstance: process.env.PROCESSOR_INSTANCE,

  zaloSecretKey: process.env.ZALO_SECRET_KEY,
  zaloAppId: process.env.ZALO_APP_ID,
  zaloCode: process.env.ZALO_CODE,

  metabaseUrl: process.env.METABASE_URL,
  metabaseKey: process.env.METABASE_KEY,
  metabaseEmbedKey: process.env.METABASE_EMBED_KEY,

  integratedPrescriptionUrl: process.env.INTEGRATED_PRESCRIPTION_URL,
  prescriptionPasswordEncryptionKey: process.env.PRESCRIPTION_PASSWORD_ENCRYPTION_KEY,

  // MOBILE
  mobileAccessTokenSecret: process.env.MOBILE_ACCESS_TOKEN_SECRET,
  mobileAccessTokenExpTime: process.env.MOBILE_ACCESS_TOKEN_EXPIRATION_TIME,
  mobileRefreshTokenSecret: process.env.MOBILE_REFRESH_TOKEN_SECRET,
  mobileRefreshTokenExpTime: process.env.MOBILE_REFRESH_TOKEN_EXPIRATION_TIME,
  mobileOtpExpTime: process.env.OTP_EXPIRATION_TIME,
  mobileOtpResendTime: process.env.OTP_RESEND_TIME,

  gmailClientId: process.env.GMAIL_CLIENT_ID,
  gmailClientSecret: process.env.GMAIL_CLIENT_SECRET,
  gmailRefreshToken: process.env.GMAIL_REFRESH_TOKEN,
  gmailUser: process.env.GMAIL_USER,

  orderToInvoiceDelay: process.env.ORDER_TO_INVOICE_DELAY,

  serverType: process.env.SERVER_TYPE,
  otpEnv: process.env.OTP_ENV,
}));
