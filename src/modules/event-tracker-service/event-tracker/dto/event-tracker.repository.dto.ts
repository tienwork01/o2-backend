import { $Enums, ProblemEventStatus } from '@prisma/client';

export namespace Repository {
  export type CreateProblemEventParams = {
    eventObjectKey: string;
    eventObjectType: $Enums.EventObjectType;
    eventType?: string;
    message: string;
    fromService?: string;
    platformId?: number;
    traceId?: string;
    status?: ProblemEventStatus;
    userId?: number;
    userName?: string;
  };

  export type GetProblemsEventParams = {
    platformId: number;
    status?: ProblemEventStatus;
    page?: number;
    pageSize?: number;
  };

  export type GetProblemsEventResult = {
    page: number;
    pageSize: number;
    total: number;
    items: ProblemEvent[];
  };

  export type UpdateProblemData = {
    id: number;
    platformId: number;
    status?: ProblemEventStatus;
  };

  export type ProblemEvent = {
    id: number;
    eventObjectKey: string;
    eventObjectType: string;
    message: string;
    fromService: string;
    platformId: number;
    traceId?: string;
    status: ProblemEventStatus;
    userId?: number;
    userName?: string;
    createdAt: Date;
    updatedAt: Date;
  };
}
