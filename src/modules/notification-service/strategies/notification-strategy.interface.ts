// Strategy interface for notification channels
export interface INotificationStrategy {
  /**
   * Send OTP to customer
   */
  sendOtpToCustomer(platformId: number, otpCode: string, data: { phone?: string; email?: string }): Promise<void>;

  /**
   * Send signature warning notification
   */
  sendSignatureWarning?(platformId: number, date: string, data: { phone?: string; email?: string }): Promise<void>;

  /**
   * Get the channel name for this strategy
   */
  getChannelName(): string;
}

/**
 * Extended interface for strategies that support employee notifications
 */
export interface IEmployeeNotificationStrategy extends INotificationStrategy {
  /**
   * Send notification to employee/staff
   */
  sendToEmployee?(
    platformId: number,
    employeeId: number,
    employeeName: string,
    message: string,
    templateId?: number,
    phone?: string,
  ): Promise<void>;
}

