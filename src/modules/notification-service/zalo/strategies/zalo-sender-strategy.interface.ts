export interface IZaloSenderStrategy {
  sendZalo(name: string, notificationId: number, data: any): Promise<void>;
  getBodyToSendZalo(name: string, data: any): any;
  getAccessTokenByRefreshToken(): Promise<void>;
  ensureValidToken(): Promise<void>;
  initializeTokens(): Promise<void>;
  initializeTokensUsingAuthCode(code: string, codeVerifier: string): Promise<string | null>;
  createAuthRequest(): Promise<{ redirectUrl: string; codeVerifier: string; state: string }>;
  getAppId(): string;
  getSecretKey(): string;
}
