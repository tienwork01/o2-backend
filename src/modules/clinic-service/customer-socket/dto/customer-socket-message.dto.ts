export interface CustomerSocketMessage<T = unknown> {
  message: string;
  data: T;
}

export type CustomerSocketEventType = 'newVisit';
