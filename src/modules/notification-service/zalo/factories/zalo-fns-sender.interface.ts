/**
 * Base interface for Zalo senders
 * Supports both FNS and Direct API modes
 */
export interface IZaloSender {
  /**
   * Send message
   */
  sendMessage(
    templateId: string,
    phone: string,
    data: Record<string, string>,
    notificationId?: number,
  ): Promise<void>;

  /**
   * Get channel type (OTP or CARE)
   */
  getChannelType(): ZaloChannelType;

  /**
   * Get app ID for this channel
   */
  getAppId(): string;

  /**
   * Get secret key for this channel (for direct API mode)
   */
  getSecretKey?(): string;

  /**
   * Initialize tokens (for direct API mode only)
   * Called on module initialization
   */
  initializeTokens?(): Promise<void>;

  /**
   * Ensure token is valid, refresh if needed (for direct API mode only)
   * Called during daily token expiry check
   */
  ensureValidToken?(): Promise<void>;
}

/**
 * Interface for Zalo FNS senders (legacy, kept for backward compatibility)
 * @deprecated Use IZaloSender instead
 */
export interface IZaloFnsSender extends IZaloSender {
  // All methods inherited from IZaloSender
}

export enum ZaloChannelType {
  OTP = 'OTP', // O2 skin - for OTP (security)
  CARE = 'CARE', // O2 skin chăm sóc khách hàng - for other messages
}

