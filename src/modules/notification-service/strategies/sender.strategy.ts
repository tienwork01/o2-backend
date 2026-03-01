export interface ISenderStrategy {
  sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string, email?: string }): Promise<void>;
  sendSignatureWarning?(date: string, data: { phone?: string, email?: string }): Promise<void>;
}
