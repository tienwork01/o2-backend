export type CreateRequestLogParams = {
  platformId: number;
  userId?: number;
  userName?: string;
  method: string;
  path: string;
  ip: string;
  body?: object | string;
  query?: object | string;
  params?: object | string;
};
