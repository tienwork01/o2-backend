// This enum is deprecated, use ZaloChannelType from factories/zalo-fns-sender.interface.ts
// Keeping for backward compatibility
export enum ZaloChannelType {
  OTP = 'OTP',
  CARE = 'CARE',
}

// Re-export from the new location
export { ZaloChannelType as ZaloChannelTypeNew } from './factories/zalo-fns-sender.interface';



